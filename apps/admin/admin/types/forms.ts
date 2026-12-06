import type { ComponentType, ReactNode } from "react";

export type FieldType =
  | "text"
  | "textarea"
  | "select"
  | "checkbox"
  | "toggle"
  | "date"
  | "number"
  | "url"
  | "color"
  | "markdown";

export interface FieldConfig {
  name: string;
  label: string;
  type?: FieldType;
  placeholder?: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  options?: Array<{ label: string; value: string }>;
  optional?: boolean;
  readOnly?: boolean;
  disabled?: boolean;
  span?: 1 | 2 | 3;
  rows?: number;
  prefix?: string;
  suffix?: string;
  fromYear?: number;
  imagePreview?: boolean;
  inputClassName?: string;
}

export interface FieldGroup {
  title?: string;
  fields: Array<FieldConfig>;
  cols?: number;
  col?: 1 | 2;
  row?: number;
  fullWidth?: boolean;
}

export interface TabConfig {
  label: string;
  icon?: ComponentType<{ className?: string }>;
  groups?: Array<FieldGroup>;
  content?: ReactNode;
  columns?: 1 | 2;
}

export interface FormConfig {
  groups?: Array<FieldGroup>;
  tabs?: Array<TabConfig>;
}
