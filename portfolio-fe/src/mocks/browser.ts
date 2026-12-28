// MSWのブラウザ用worker。起動は content-api.ts の prepareMocks が担う。
import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";
export const worker = setupWorker(...handlers);
