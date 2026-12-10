import React, { type ReactNode } from "react";

function pass<T extends Record<string, unknown>>(props: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k in props) {
    const v = props[k];
    if (typeof v === "function") continue;
    if (k === "accessibilityLabel") {
      out["aria-label"] = v;
      continue;
    }
    if (k === "style") {
      // Expõe o estilo achatado para os testes conferirem (ex.: safe area).
      out["data-style"] = JSON.stringify(Object.assign({}, ...[v].flat(Infinity).filter(Boolean)));
      continue;
    }
    if ( k === "numberOfLines" || k === "autoCapitalize" || k === "autoCorrect" || k === "secureTextEntry" || k === "placeholderTextColor" || k === "textAlignVertical" || k === "autoFocus" || k === "multiline" || k === "elevation" || k === "transparent" || k === "animationType" || k === "horizontal" || k === "showsHorizontalScrollIndicator" || k === "contentContainerStyle" || k === "keyboardShouldPersistTaps" || k === "returnKeyType" || k === "submitBehavior") continue;
    out[k] = v;
  }
  return out;
}

export const View = ({ children, ...rest }: { children?: ReactNode } & Record<string, unknown>) =>
  React.createElement("div", pass(rest), children);

export const Text = ({ children, ...rest }: { children?: ReactNode } & Record<string, unknown>) =>
  React.createElement("span", pass(rest), children);

interface TextInputProps {
  value?: string;
  onChangeText?: (v: string) => void;
  secureTextEntry?: boolean;
}

export const TextInput = React.forwardRef<HTMLInputElement, TextInputProps & Record<string, unknown>>(
  (props, ref) => {
    const onChange = (e: { target: { value: string } }) => {
      const cb = props.onChangeText as ((v: string) => void) | undefined;
      if (cb) cb(e.target.value);
    };
    return React.createElement("input", {
      ref,
      type: String(props.secureTextEntry) === "true" ? "password" : "text",
      value: props.value,
      onChange,
      onKeyDown: (e: { key: string }) => {
        if (e.key === "Enter") (props.onSubmitEditing as (() => void) | undefined)?.();
      },
      placeholder: props.placeholder as string | undefined,
      "aria-label": props.accessibilityLabel as string | undefined,
    });
  },
);

export const TouchableOpacity = ({ children, onPress, ...rest }: { children?: ReactNode; onPress?: () => void } & Record<string, unknown>) =>
  React.createElement("button", { onClick: onPress, ...pass(rest) }, children);

export const FlatList = <T,>({ data, keyExtractor, renderItem, ListEmptyComponent }: {
  data: T[] | undefined;
  keyExtractor: (item: T) => string;
  renderItem: ({ item }: { item: T }) => ReactNode;
  ListEmptyComponent?: ReactNode;
}) =>
  React.createElement(
    "div",
    { "data-testid": "flatlist" },
    (!data || data.length === 0) && ListEmptyComponent,
    (data ?? []).map((item, i) =>
      React.createElement("div", { key: keyExtractor(item), "data-index": i }, renderItem({ item })),
    ),
  );

export const StyleSheet = {
  create: <T extends Record<string, unknown>>(styles: T): T => styles,
  absoluteFill: {},
};

class AnimatedValue {
  constructor(public v: number) {}
  interpolate() {
    return this;
  }
}
export const Animated = {
  Value: AnimatedValue,
  // Sem animação nos testes: o valor vai direto ao destino e o callback roda.
  timing: (val: AnimatedValue, cfg: { toValue: number }) => ({
    start: (cb?: (r: { finished: boolean }) => void) => {
      val.v = cfg.toValue;
      cb?.({ finished: true });
    },
  }),
  View: ({ children, style: _s, ...rest }: { children?: ReactNode; style?: unknown } & Record<string, unknown>) =>
    React.createElement("div", pass(rest), children),
};
export const Easing = { out: (f: unknown) => f, in: (f: unknown) => f, cubic: () => 0 };

export const ScrollView = ({ children, ...rest }: { children?: ReactNode } & Record<string, unknown>) =>
  React.createElement("div", pass(rest), children);

export const KeyboardAvoidingView = ({ children }: { children?: ReactNode }) =>
  React.createElement("div", null, children);

export const Modal = ({ children, visible = true, ...rest }: { children?: ReactNode; visible?: boolean } & Record<string, unknown>) =>
  visible ? React.createElement("div", { "data-testid": "modal", ...pass(rest) }, children) : null;

export const ActivityIndicator = ({ ...rest }: Record<string, unknown>) =>
  React.createElement("div", { "data-testid": "activity-indicator", ...pass(rest) }, "Loading...");

export const RefreshControl = ({ ...rest }: Record<string, unknown>) =>
  React.createElement("div", { "data-testid": "refresh-control", ...pass(rest) });

export const Alert = {
  alert: () => {},
};

export const StatusBar = () => null;

export const Platform = { OS: "android" as const, select: <T,>(o: { android?: T; default?: T }): T | undefined => o.android ?? o.default };
