declare module "virtual:work-content" {
  const content: Record<string, import("./lib/content").PortfolioDetail>;
  export default content;
}
