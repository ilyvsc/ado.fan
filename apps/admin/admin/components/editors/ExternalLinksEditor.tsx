"use client";

import type { Control } from "react-hook-form";

import { SiNiconico, SiYoutube } from "@icons-pack/react-simple-icons";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray, useWatch } from "react-hook-form";

import { JsonEditor } from "@/admin/components/editors/JsonEditor";
import { JsonModeHeader } from "@/admin/components/editors/JsonModeHeader";
import { serialize } from "@/admin/components/editors/serialize-json";
import {
  ADD_BUTTON,
  BASE_INPUT,
  FIELD_LABEL,
  FORM_MESSAGE,
  OPTIONAL,
  TRASH_BUTTON,
} from "@/admin/forms/modules/fields/field-utils";
import { Button } from "@/components/ui/button";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isString } from "@/lib/guards";
import { cn } from "@/lib/utils";

const LINK_TYPES = [
  { value: "youtubeVideo", label: "YouTube Video" },
  { value: "nicoVideo", label: "Nico Video" },
  { value: "link", label: "Link" },
  { value: "embed", label: "Embed" },
] as const;

function valuePlaceholder(type: string | undefined) {
  if (type === "youtubeVideo") {
    return "YouTube video ID";
  }
  if (type === "nicoVideo") {
    return "Nico video ID";
  }
  return "URL";
}

function LinkRow({
  control,
  fieldName,
  index,
  onRemove,
}: {
  control: Control;
  fieldName: string;
  index: number;
  onRemove: () => void;
}) {
  const watchedType: unknown = useWatch({
    control,
    name: `${fieldName}.${index}.type`,
  });
  const watchedValue: unknown = useWatch({
    control,
    name: `${fieldName}.${index}.value`,
  });
  const type = isString(watchedType) ? watchedType : undefined;
  const value = isString(watchedValue) ? watchedValue : undefined;

  const watchHref =
    (type === "youtubeVideo" || type === "nicoVideo") && value
      ? value.startsWith("http")
        ? value
        : type === "youtubeVideo"
          ? `https://youtube.com/watch?v=${value}`
          : `https://www.nicovideo.jp/watch/${value}`
      : null;

  const WatchIcon = type === "youtubeVideo" ? SiYoutube : SiNiconico;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-lg border border-foreground/8 bg-background p-2.5",
        "transition-colors duration-150 hover:border-foreground/20",
      )}
    >
      <div className="flex items-center gap-2">
        <FormField
          control={control}
          name={`${fieldName}.${index}.type`}
          render={({ field }) => (
            <FormItem className="w-36 shrink-0 space-y-0">
              <FormLabel className="sr-only">Type</FormLabel>
              <Select onValueChange={field.onChange} value={String(field.value ?? "")}>
                <FormControl>
                  <SelectTrigger
                    className={cn(BASE_INPUT, "flex items-center justify-between")}
                  >
                    <SelectValue placeholder="Type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent className="rounded-lg border border-foreground/12 bg-background shadow-xl">
                  {LINK_TYPES.map((t) => (
                    <SelectItem
                      key={t.value}
                      value={t.value}
                      className="cursor-pointer rounded-md py-1.5 pr-3 pl-8 text-sm text-foreground hover:bg-foreground/5 focus:bg-ado-primary/10 focus:text-foreground"
                    >
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage className={FORM_MESSAGE} />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${fieldName}.${index}.value`}
          render={({ field }) => (
            <FormItem className="min-w-0 flex-1 space-y-0">
              <FormLabel className="sr-only">Link value</FormLabel>
              <FormControl>
                <Input
                  placeholder={valuePlaceholder(type)}
                  {...field}
                  value={String(field.value ?? "")}
                  className={BASE_INPUT}
                />
              </FormControl>
              <FormMessage className={FORM_MESSAGE} />
            </FormItem>
          )}
        />
        <div className="flex shrink-0 items-center gap-1">
          {watchHref && (
            <a
              href={watchHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-8 items-center gap-1.5 rounded-md border border-foreground/10 bg-foreground/5 px-2.5 text-xs text-muted-foreground/50 transition-colors hover:border-foreground/20 hover:text-foreground"
            >
              <WatchIcon className="size-3" />
              Watch
            </a>
          )}
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Remove link"
            className={TRASH_BUTTON}
            onClick={onRemove}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-1.5 border-l border-foreground/8 pl-3">
        <FormField
          control={control}
          name={`${fieldName}.${index}.title`}
          render={({ field }) => (
            <FormItem className="space-y-0">
              <FormLabel className={FIELD_LABEL}>Title{OPTIONAL}</FormLabel>
              <FormControl>
                <Input
                  placeholder="Display name shown to visitors"
                  {...field}
                  value={String(field.value ?? "")}
                  className={BASE_INPUT}
                />
              </FormControl>
              <FormMessage className={FORM_MESSAGE} />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name={`${fieldName}.${index}.description`}
          render={({ field }) => (
            <FormItem className="space-y-0">
              <FormLabel className={FIELD_LABEL}>Description{OPTIONAL}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Short note or context about this link"
                  {...field}
                  value={String(field.value ?? "")}
                  className={cn(BASE_INPUT, "h-auto resize-none py-1.5")}
                  rows={2}
                />
              </FormControl>
              <FormMessage className={FORM_MESSAGE} />
            </FormItem>
          )}
        />
      </div>
    </div>
  );
}

interface ExternalLinksEditorProps {
  control: Control;
  fieldName: string;
}

export function ExternalLinksEditor({ control, fieldName }: ExternalLinksEditorProps) {
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: fieldName,
  });

  const [jsonMode, setJsonMode] = useState(false);
  const [jsonText, setJsonText] = useState("");
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonValid, setJsonValid] = useState(true);

  const enterJsonMode = () => {
    setJsonText(serialize(fields.map(({ id: _id, ...rest }) => rest)));
    setJsonError(null);
    setJsonMode(true);
  };

  const exitJsonMode = () => {
    try {
      const parsed: unknown = JSON.parse(jsonText);
      if (!Array.isArray(parsed)) {
        throw new Error("Must be an array");
      }
      replace(parsed);
      setJsonError(null);
      setJsonMode(false);
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : "Invalid JSON");
    }
  };

  return (
    <div className="flex min-h-48 w-full flex-col gap-3 rounded-lg border border-foreground/12 bg-foreground/2 p-4">
      <JsonModeHeader
        title="External Links"
        description="Link this song to platform videos and external resources. YouTube and NicoNico entries unlock the Watch button on public pages."
        jsonMode={jsonMode}
        disabled={jsonMode && !jsonValid}
        onToggle={jsonMode ? exitJsonMode : enterJsonMode}
      />

      {jsonMode ? (
        <JsonEditor
          value={jsonText}
          onChange={(v) => {
            setJsonText(v);
            setJsonError(null);
          }}
          rows={12}
          label="External links JSON"
          error={jsonError}
          onValidityChange={setJsonValid}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:items-start">
            {fields.map((link, index) => (
              <LinkRow
                key={link.id}
                control={control}
                fieldName={fieldName}
                index={index}
                onRemove={() => {
                  remove(index);
                }}
              />
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={ADD_BUTTON}
            onClick={() => {
              append({
                type: "link",
                value: "",
                title: null,
                description: null,
              });
            }}
          >
            <Plus className="size-3.5" />
            Add link
          </Button>
        </>
      )}
    </div>
  );
}
