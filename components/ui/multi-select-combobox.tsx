
"use client"

import * as React from "react"
import { Check, X, ChevronsUpDown } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Badge } from "./badge";

interface MultiSelectComboboxProps {
    options: { value: string; label: string }[];
    selected: string[];
    onChange: (selected: string[]) => void;
    placeholder?: string;
    searchPlaceholder?: string;
    noResultsText?: string;
    className?: string;
}

export function MultiSelectCombobox({ 
    options, 
    selected,
    onChange, 
    placeholder, 
    searchPlaceholder, 
    noResultsText, 
    className 
}: MultiSelectComboboxProps) {
  const [open, setOpen] = React.useState(false);

  const handleToggle = (value: string) => {
    onChange(
        selected.includes(value) 
        ? selected.filter(item => item !== value)
        : [...selected, value]
    );
  };

  const getLabel = (value: string) => options.find(o => o.value === value)?.label || value;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div role="combobox" aria-expanded={open} className={cn("relative w-full", className)}>
          <div
            className={cn(
              buttonVariants({ variant: "outline" }),
              "w-full justify-between font-normal h-auto min-h-10 pr-10"
            )}
          >
            <div className="flex gap-1 flex-wrap">
              {selected.length > 0 ? (
                selected.map(value => (
                  <Badge
                    key={value}
                    variant="secondary"
                    className="rounded-sm pr-1"
                  >
                    {getLabel(value)}
                    <button
                      className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        handleToggle(value);
                      }}
                    >
                      <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                    </button>
                  </Badge>
                ))
              ) : (
                <span className="text-muted-foreground">{placeholder || "Seleccionar..."}</span>
              )}
            </div>
            <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50 absolute right-3 top-1/2 -translate-y-1/2" />
          </div>
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
        <Command>
          <CommandInput placeholder={searchPlaceholder || "Buscar..."} />
          <CommandList>
            <CommandEmpty>{noResultsText || "No se encontraron resultados."}</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  onSelect={() => handleToggle(option.value)}
                >
                  <Check
                    className={cn(
                      "mr-2 h-4 w-4",
                      selected.includes(option.value) ? "opacity-100" : "opacity-0"
                    )}
                  />
                  {option.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
