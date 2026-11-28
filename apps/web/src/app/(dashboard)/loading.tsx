import { WaveformLoader } from "@/components/ui/waveform-loader";

export default function DashboardLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <WaveformLoader size="md" label="Loading workspace pane..." />
    </div>
  );
}
