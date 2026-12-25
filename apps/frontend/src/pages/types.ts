import type { ComponentType, LazyExoticComponent } from "react";

export interface PageRoute {
  path: string;
  title: string;
  Component: LazyExoticComponent<ComponentType>;
}
