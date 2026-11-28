import { WaveformLoader } from "@/components/ui/waveform-loader";

export default function RootLoading() {
  return (
    <div className="min-h-screen bg-[#080809] flex items-center justify-center">
      <WaveformLoader size="lg" label="Loading VOID..." />
    </div>
  );
}
