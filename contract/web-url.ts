import { z } from "zod";

/** 画面でリンクにする URL。開くと何かが動く形（javascript: など）は受け取らない。 */
export const webUrl = z.url({ protocol: /^https?$/ }).max(2000);
