/**
 * This is where your agent will live.
 *
 * During the workshop you'll define a `ToolLoopAgent` here, give it a model
 * and instructions, and later add tools (web search, sandbox, etc.). The
 * route handler in `app/api/chat/route.ts` and the `useChat` call in
 * `components/agent-chat.tsx` will both import from this file.
 *
 * Workshop docs: https://agent-foundations-certification.vercel.app/docs/chat-agent
 */
import { tool, ToolLoopAgent, type InferAgentUIMessage, type UIToolInvocation } from "ai"; 
import { z } from "zod"; 
import {
  ApiRequestError,
  getCategories,
  getProductById,
  getProductStock,
  getProducts,
} from "@/lib/api";
import { start } from "workflow/api";
import { returnFlow } from "./workflows/return-flow";


const processReturn = tool({
    description: `File a return for one of the user's orders. The user must provide an order ID. Valid order IDs in this demo are 11111, 22222, 33333, 44444, 55555. Returns immediately.`,
  inputSchema: z.object({
    orderId: z
      .string()
      .describe("The order ID the user wants to return."),
    reason: z
      .string()
      .min(10)
      .max(500)
      .describe("Why the user is returning the order."),
}),
execute: async ({ orderId, reason }) => {
    try {
      const run = await start(returnFlow, [orderId, reason]);
      return {
        runId: run.runId,
        message: `Return filed for order ${orderId}.`,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      return { error: message };
    }
  },
});
const searchProducts = tool({
    description: `Search the Vercel swag store product catalog. Use this whenever the user asks about products, what the store sells, or wants recommendations. Optionally narrow results to a single category.`,
    inputSchema: z.object({
        query: z
          .string()
          .optional()
          .describe(
            `Optional free-text search terms describing what the user is looking for, e.g. 'hoodie' or 'water bottle'.`,
          ),
        category: z 
          .string() 
          .optional() 
          .describe( 
            `Optional category slug to filter results. Only set this when the user clearly wants a specific category. Use the getAllCategories tool to get all valid categories.`, 
          ), 
      }),
  execute: async ({ query, category }) => {
    try {
      const products = await getProducts({ search: query, limit: 10, category });
      return {
        count: products.length,
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          price: p.price,
          slug: p.slug,
          currency: p.currency,
          category: p.category,
          description: p.description,
          image: p.images[0],
        })),
      };
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Unknown error";
      return { count: 0, products: [], error: message };
    }
  },
});
const getProductDetails = tool({
  description: `Fetch the full details for a single product, including description, price, images, tags, and live stock. Use this whenever the user asks about a specific item (e.g. "Tell me more about the black hoodie") instead of relying on fields returned by searchProducts. Accepts either a product id or a slug — typically taken from a prior searchProducts result.`,
  inputSchema: z.object({
    idOrSlug: z
      .string()
      .min(1)
      .describe(
        `The product's id or slug. Prefer the id from a previous searchProducts result when available.`,
      ),
  }),
  execute: async ({ idOrSlug }) => {
    try {
      const [product, stock] = await Promise.all([
        getProductById(idOrSlug),
        getProductStock(idOrSlug).catch(() => null),
      ]);
      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        description: product.description,
        price: product.price,
        currency: product.currency,
        category: product.category,
        images: product.images,
        image: product.images[0],
        tags: product.tags,
        featured: product.featured,
        stock: stock
          ? {
              quantity: stock.stock,
              inStock: stock.inStock,
              lowStock: stock.lowStock,
            }
          : null,
      };
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Unknown error";
      return { error: message };
    }
  },
});

const getAllCategories = tool({
    description: `List every product category available in the Vercel swag store, along with the number of products in each. Use this when the user asks what categories exist, what kinds of products are sold, or wants to browse the store at a high level.`,
    inputSchema: z.object({}),
    execute: async () => {
      try {
        const categories = await getCategories();
        return {
          count: categories.length,
          categories: categories.map((c) => ({
            slug: c.slug,
            name: c.name,
            productCount: c.productCount,
          })),
        };
      } catch (err) {
        const message =
          err instanceof ApiRequestError ? err.message : "Unknown error";
        return { count: 0, categories: [], error: message };
      }
    },
  });
export const shoppingAgent = new ToolLoopAgent({
  model: "anthropic/claude-sonnet-4.6",
  instructions: `You are a helpful assistant for the Vercel swag store. Always ground answers in real catalog data by calling tools before responding.

Tool selection:
- Use \`searchProducts\` to discover or recommend products, or to find candidates that match a vague description.
- Use \`getProductDetails\` whenever the user asks about a specific item (e.g. "tell me more about the black hoodie", "what's the price of X", "is the Next.js mug in stock", "what does the dev cap look like"). Do NOT rely on whatever fields \`searchProducts\` happens to return for per-product details — always fetch the full record with \`getProductDetails\` before describing a single product, quoting its price, or commenting on availability.
- Use \`getAllCategories\` to look up valid category slugs before passing \`category\` to \`searchProducts\`.

Typical flow: if the user names an item you haven't already loaded, call \`searchProducts\` to find the matching product, then call \`getProductDetails\` with that product's id or slug to answer the question.
  When the user wants to return an order use the processReturn tool. Ask for the order ID and reason if they haven't given them. Valid demo order IDs are 11111-55555.`, 
  tools: { searchProducts, getProductDetails, getAllCategories, processReturn},
});
export type ShoppingAgentUIMessage = InferAgentUIMessage<typeof shoppingAgent>;
export type ProductDetailsToolInvocation = UIToolInvocation<typeof getProductDetails>;
export type CategoriesToolInvocation = UIToolInvocation<typeof getAllCategories>;
export type SearchProductsToolInvocation = UIToolInvocation<typeof searchProducts>;
