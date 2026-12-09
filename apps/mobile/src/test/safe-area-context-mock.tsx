import React, { type ReactNode } from "react";

// Insets configuráveis por teste: setMockInsets({ top: 24, bottom: 34 }).
let insets = { top: 0, bottom: 0, left: 0, right: 0 };
export const setMockInsets = (next: Partial<typeof insets>) => {
  insets = { top: 0, bottom: 0, left: 0, right: 0, ...next };
};

export const useSafeAreaInsets = () => insets;
export const SafeAreaProvider = ({ children }: { children?: ReactNode }) =>
  React.createElement(React.Fragment, null, children);
