"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { SITE, getWhatsAppUrl } from "@/config/site";
import { consentKey, consentValue, metricsAllowed, stopGoogleAnalytics } from "@/lib/privacy";
import GoogleAnalytics from "./GoogleAnalytics";
import WebVitals from "./WebVitals";

export default function PrivacySettings() {
    const dialog = useRef<HTMLDialogElement>(null);
    const [enabled, setEnabled] = useState(false);
    const [error, setError] = useState(false);

    useEffect(() => {
        const sync = () => {
            const allowed = metricsAllowed();
            if (enabled && !allowed && SITE.googleAnalyticsId) {
                stopGoogleAnalytics();
                window.location.reload();
            }
            setEnabled(allowed);
        };
        sync();
        window.addEventListener("storage", sync);
        window.addEventListener("pageshow", sync);
        return () => {
            window.removeEventListener("storage", sync);
            window.removeEventListener("pageshow", sync);
        };
    }, [enabled]);

    function choose(allow: boolean) {
        try {
            window.localStorage.setItem(consentKey, allow ? consentValue : "off");
            setError(false);
            setEnabled(allow);
            dialog.current?.close();
            if (!allow && SITE.googleAnalyticsId) {
                stopGoogleAnalytics();
                if (enabled) window.location.reload();
            }
        } catch {
            setError(true);
            if (!allow) {
                setEnabled(false);
                stopGoogleAnalytics();
            }
        }
    }

    return (
        <>
            <button type="button" className="privacy-link" onClick={() => dialog.current?.showModal()}>
                Privacidad y métricas
            </button>
            <dialog className="privacy-dialog" ref={dialog} aria-labelledby="privacy-title">
                <div className="privacy-heading">
                    <h2 id="privacy-title">Privacidad y métricas</h2>
                    <button type="button" aria-label="Cerrar" onClick={() => dialog.current?.close()}>
                        <X size={20} aria-hidden="true" />
                    </button>
                </div>
                <div className="privacy-copy" tabIndex={0} role="region" aria-label="Uso de datos">
                    <p>Podés ver las clases y escribirme sin activar las métricas.
                        Este navegador guarda tus preferencias de tema y privacidad hasta que las cambies
                        o borres los datos del sitio.</p>
                    <p>Si las activás, registro la página, la hora, el rendimiento y qué botón de WhatsApp
                        usaste para mejorar el sitio. No recibo el contenido del mensaje por esta vía.
                        Vercel aloja la página y puede registrar datos técnicos de conexión para operarla y protegerla.</p>
                    {SITE.googleAnalyticsId && (
                        <p>Al activar las métricas también autorizás Google Analytics. Google puede usar cookies
                            y procesar datos de conexión, dispositivo y navegación. Podés desactivarlo acá cuando quieras.</p>
                    )}
                    <p>Al abrir WhatsApp o una red social se aplican las políticas de ese servicio.
                        Para una consulta sobre un menor, escribime como adulto responsable y evitá enviar datos
                        personales innecesarios.</p>
                    <p>Si querés consultar o pedir que elimine tus datos,{" "}
                        <a href={getWhatsAppUrl("Hola, tengo una consulta sobre mis datos.")}
                            rel="noopener noreferrer" target="_blank">escribime por WhatsApp</a>. Florencia · Poπ, San Juan.</p>
                </div>
                <p role="status"><strong>Métricas {enabled ? "activadas" : "desactivadas"}</strong></p>
                {error && <p role="alert">No pude guardar tu elección. Revisá los permisos de almacenamiento del navegador.</p>}
                <div className="privacy-actions">
                    <button type="button" className="button button--ghost" onClick={() => choose(false)}>
                        {enabled ? "Desactivar" : "Seguir sin métricas"}
                    </button>
                    <button type="button" className="button button--ghost" onClick={() => choose(true)}>
                        {enabled ? "Mantener activadas" : "Activar métricas"}
                    </button>
                </div>
            </dialog>
            {enabled && <><WebVitals /><GoogleAnalytics /></>}
        </>
    );
}
