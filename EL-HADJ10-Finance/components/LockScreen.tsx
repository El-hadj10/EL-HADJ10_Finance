import { useEffect, useRef, useState } from "react";
import { Fingerprint } from "lucide-react";
import { biometric } from "../lib/biometric";
import styles from "./LockScreen.module.css";

export function BootScreen({ mark = "F" }: { mark?: string }) {
  return (
    <div className={styles.boot} aria-hidden="true">
      <div className={styles.bootMark}>{mark}</div>
    </div>
  );
}

export function LockScreen({ onUnlocked, appName = "Finance", mark = "F" }: { onUnlocked: () => void; appName?: string; mark?: string }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const attempted = useRef(false);

  async function unlock() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    try {
      const result = await biometric.authenticate();
      if (result.success) {
        onUnlocked();
        return;
      }
      setMessage("Empreinte non reconnue. Vous pouvez réessayer ou utiliser le code de l'appareil.");
    } catch {
      setMessage("Empreinte indisponible pour le moment. Réessayez dans un instant.");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    void unlock();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={styles.lock}>
      <div className={styles.badge}>
        <div className={styles.mark}>{mark}</div>
        <div>
          <b>{appName.toUpperCase()}</b>
          <span>FINANCE</span>
        </div>
      </div>

      <div className={styles.icon}>
        <Fingerprint size={40} />
      </div>

      <h1>Votre espace est protégé</h1>
      <p>Déverrouillez avec votre empreinte pour accéder à vos finances.</p>

      <button className={styles.primary} onClick={unlock} disabled={busy}>
        <Fingerprint size={18} /> {busy ? "Vérification…" : "Déverrouiller"}
      </button>

      <div className={styles.hint} aria-live="polite">
        {message || "Le code de votre téléphone fonctionne aussi."}
      </div>

      <div className={styles.footer}>Vos opérations restent sur cet appareil</div>
    </div>
  );
}
