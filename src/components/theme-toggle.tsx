"use client";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const dark = mounted && resolvedTheme === "dark";
  return (
    <Button variant="outline" className="min-w-11 px-3" onClick={() => setTheme(dark ? "light" : "dark")} aria-label={dark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
      {dark ? <Sun aria-hidden /> : <Moon aria-hidden />}
      <span className="hidden sm:inline">{dark ? "Modo claro" : "Modo oscuro"}</span>
    </Button>
  );
}
