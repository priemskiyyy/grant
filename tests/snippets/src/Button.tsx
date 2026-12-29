import type { ReactNode } from "react";

type ButtonProps = {
  children: ReactNode;
  isLoading?: boolean;
  isDisabled?: boolean;
  onPress?: () => void | Promise<void>;
};

/** Any button of an app. */
export const Button = ({ children }: ButtonProps) => (
  <button type="button">{children}</button>
);
