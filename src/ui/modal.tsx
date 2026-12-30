import { Component, useRef, useEffect, type ReactNode } from "react";
import { X } from "lucide-react";
class PanelBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <p role="alert">
        No se pudo mostrar este panel. Ciérralo para volver a la agenda y revisa
        los datos.
      </p>
    ) : (
      this.props.children
    );
  }
}
export function Modal({
  title,
  children,
  close,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog ref={ref} onCancel={close} aria-label={title}>
      <div className="row">
        <h2>{title}</h2>
        <button aria-label="Cerrar" onClick={close}>
          <X />
        </button>
      </div>
      <p hidden data-feedback="" className="warning" role="alert" />
      <PanelBoundary>{children}</PanelBoundary>
    </dialog>
  );
}
