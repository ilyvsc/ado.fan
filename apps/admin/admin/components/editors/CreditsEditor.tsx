"use client";

import type { Control } from "react-hook-form";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useFieldArray } from "react-hook-form";

import { JsonEditor } from "@/admin/components/editors/JsonEditor";
import { JsonModeHeader } from "@/admin/components/editors/JsonModeHeader";
import { serialize } from "@/admin/components/editors/serialize-json";
import {
  ADD_BUTTON,
  BASE_INPUT,
  FIELD_LABEL,
  FORM_MESSAGE,
  OPTIONAL,
  REQUIRED,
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
import { cn } from "@/lib/utils";

function EntityFields({ roleIndex, control }: { roleIndex: number; control: Control }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `credits.credits.${roleIndex}.entities`,
  });

  return (
    <div className="flex flex-col gap-2 border-l border-foreground/10 pl-4">
      {fields.map((entity, entityIndex) => (
        <div key={entity.id} className="flex items-end gap-2">
          <FormField
            control={control}
            name={`credits.credits.${roleIndex}.entities.${entityIndex}.name`}
            render={({ field }) => (
              <FormItem className="flex-1 space-y-0">
                {entityIndex === 0 && (
                  <FormLabel className={FIELD_LABEL}>Name{REQUIRED}</FormLabel>
                )}
                <FormControl>
                  <Input placeholder="e.g. Ado" {...field} className={BASE_INPUT} />
                </FormControl>
                <FormMessage className={FORM_MESSAGE} />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name={`credits.credits.${roleIndex}.entities.${entityIndex}.romanizedName`}
            render={({ field }) => (
              <FormItem className="flex-1 space-y-0">
                {entityIndex === 0 && (
                  <FormLabel className={FIELD_LABEL}>Romanized name{OPTIONAL}</FormLabel>
                )}
                <FormControl>
                  <Input placeholder="e.g. Ado" {...field} className={BASE_INPUT} />
                </FormControl>
                <FormMessage className={FORM_MESSAGE} />
              </FormItem>
            )}
          />
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Remove entity"
            className={cn(TRASH_BUTTON, entityIndex === 0 && "mt-5")}
            onClick={() => {
              remove(entityIndex);
            }}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={ADD_BUTTON}
        onClick={() => {
          append({ name: "", romanizedName: "" });
        }}
      >
        <Plus className="size-3.5" />
        Add entity
      </Button>
    </div>
  );
}

export function CreditsEditor({ control }: { control: Control }) {
  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "credits.credits",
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
        title="Credits"
        description="Attribute roles and contributors. Each role groups the people or organizations responsible for that contribution."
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
          rows={14}
          label="Credits JSON"
          error={jsonError}
          onValidityChange={setJsonValid}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:items-start">
            {fields.map((role, roleIndex) => (
              <div
                key={role.id}
                className={cn(
                  "flex flex-col gap-3 rounded-lg border border-foreground/8 bg-background p-3",
                  "transition-colors duration-150 hover:border-foreground/20",
                )}
              >
                <div className="flex items-end gap-2">
                  <FormField
                    control={control}
                    name={`credits.credits.${roleIndex}.role`}
                    render={({ field }) => (
                      <FormItem className="flex-1 space-y-0">
                        <FormLabel className={FIELD_LABEL}>Role{REQUIRED}</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="e.g. Composer, Lyricist"
                            {...field}
                            className={cn(BASE_INPUT, "font-medium")}
                          />
                        </FormControl>
                        <FormMessage className={FORM_MESSAGE} />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label="Remove role"
                    className={TRASH_BUTTON}
                    onClick={() => {
                      remove(roleIndex);
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
                <EntityFields roleIndex={roleIndex} control={control} />
              </div>
            ))}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={ADD_BUTTON}
            onClick={() => {
              append({ role: "", entities: [{ name: "", romanizedName: "" }] });
            }}
          >
            <Plus className="size-3.5" />
            Add role
          </Button>
        </>
      )}
    </div>
  );
}
