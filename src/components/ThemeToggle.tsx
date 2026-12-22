"use client";

import { Moon, Sun } from "lucide-react";
import { useEffect } from "react";

const key = "popi-theme";

function syncTheme() {
    const root = document.documentElement;
    let choice: string | null = null;
    try {
        choice = window.localStorage.getItem(key);
    } catch {
        choice = root.dataset.theme ?? null;
    }
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = choice === "light" || choice === "dark"
        ? choice
        : systemDark ? "dark" : "light";
    syncBrowserColor();
}

function syncBrowserColor() {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) {
        meta.content = document.documentElement.dataset.theme === "dark" ? "#0d1428" : "#f9fbff";
    }
}

function toggleTheme() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = next;
    syncBrowserColor();
    try {
        window.localStorage.setItem(key, next);
    } catch {
        // El cambio sigue funcionando en la pestaña si el navegador bloquea el almacenamiento.
    }
}

export default function ThemeToggle() {
    useEffect(() => {
        const system = window.matchMedia("(prefers-color-scheme: dark)");
        const onStorage = (event: StorageEvent) => {
            if (event.key === key || event.key === null) syncTheme();
        };
        syncTheme();
        system.addEventListener("change", syncTheme);
        window.addEventListener("storage", onStorage);
        return () => {
            system.removeEventListener("change", syncTheme);
            window.removeEventListener("storage", onStorage);
        };
    }, []);

    return (
        <button className="theme-toggle" type="button" onClick={toggleTheme}>
            <span className="theme-light" title="Activar modo oscuro">
                <Moon size={19} aria-hidden="true" />
                <span className="theme-label">Activar modo oscuro</span>
            </span>
            <span className="theme-dark" title="Activar modo claro">
                <Sun size={20} aria-hidden="true" />
                <span className="theme-label">Activar modo claro</span>
            </span>
        </button>
    );
}
