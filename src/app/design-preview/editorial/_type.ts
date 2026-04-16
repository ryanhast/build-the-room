// Re-export shim: the canonical tokens live in src/lib/type-scale.ts so the
// live app and the prototype can never drift. When the live migration lands
// this file becomes redundant and can be deleted, after updating the two
// prototype page.tsx files to import from "@/lib/type-scale" directly.
export { RAMP, CLAMP, COLORS } from "@/lib/type-scale";
