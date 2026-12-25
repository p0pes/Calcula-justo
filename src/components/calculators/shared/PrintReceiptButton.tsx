interface PrintReceiptButtonProps {
  onBeforePrint?: () => void;
  label?: string;
}

export function PrintReceiptButton({
  onBeforePrint,
  label = 'Imprimir / Salvar PDF',
}: PrintReceiptButtonProps) {
  const handlePrint = () => {
    if (onBeforePrint) {
      onBeforePrint();
    }
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        window.print();
      }, 80);
    }
  };

  return (
    <button
      type="button"
      onClick={handlePrint}
      className="no-print mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-divider bg-paper px-3.5 py-2.5 font-mono text-xs font-medium text-ink-muted transition-colors hover:border-navy hover:bg-navy-soft/40 hover:text-ink"
    >
      <span aria-hidden="true">⎙</span>
      <span>{label}</span>
    </button>
  );
}
