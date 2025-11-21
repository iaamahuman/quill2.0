import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Mic, Square, RotateCcw, ClipboardCopy, AlertCircle, Check, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useSpeechRecognition } from "@/hooks/use-speech-recognition";
import { useAuth } from "@/contexts/auth-context";


const LANGS = [
  "en-US","en-GB","es-ES","fr-FR","de-DE","it-IT","pt-PT","hi-IN","ja-JP","ko-KR","zh-CN","ar-SA","ru-RU",
];

export function MicTranscriber() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  if (!user) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mic className="h-5 w-5 text-gray-500" />
            Live Transcription
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center text-red-600 py-8">
            You must be signed in to use transcription.
          </div>
        </CardContent>
      </Card>
    );
  }

  // ...existing code for signed-in users...
  const {
    isAvailable,
    permission,
    listening,
    lang,
    interimResults,
    transcript,
    interimTranscript,
    error,
    start,
    stop,
    reset,
    setLang,
    setInterimResults,
    requestPermission,
  } = useSpeechRecognition({ lang: "en-US", interimResults: true, continuous: true });

  const handleStart = async () => {
    const ok = await start();
    if (!ok) {
      toast({
        title: "Microphone unavailable",
        description: "Please allow mic access or try a supported browser (Chrome/Edge)",
        variant: "destructive",
      });
    } else {
      toast({ title: "Transcription started", description: "Listening..." });
    }
  };

  const handleStop = () => {
    stop();
    toast({ title: "Transcription stopped" });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText([transcript, interimTranscript].filter(Boolean).join(" "));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast({ title: "Copied to clipboard" });
    } catch {
      toast({ title: "Copy failed", variant: "destructive" });
    }
  };

  const handleExportPdf = () => {
    const fullText = [transcript, interimTranscript].filter(Boolean).join(" ").trim();
    if (!fullText) {
      toast({ title: "Nothing to export", description: "Start transcribing to generate text.", variant: "destructive" });
      return;
    }
    const title = `Transcript - ${new Date().toLocaleString()}`;
    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset='utf-8' />
<title>${title}</title>
<style>
  @page { margin: 20mm; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, Inter, Arial, sans-serif; color: #111827; }
  h1 { font-size: 20px; margin: 0 0 12px; }
  .meta { color: #6B7280; font-size: 12px; margin-bottom: 16px; }
  .content { white-space: pre-wrap; line-height: 1.6; font-size: 14px; }
</style>
</head>
<body>
  <h1>${title}</h1>
  <div class='meta'>Language: ${lang}</div>
  <div class='content'>${fullText.replace(/</g, "&lt;")}</div>
</body>
</html>`;

    const w = window.open("", "_blank", "width=820,height=900");
    if (!w) {
      toast({ title: "Popup blocked", description: "Allow popups to export PDF.", variant: "destructive" });
      return;
    }
    w.document.open();
    w.document.write(html);
    w.document.close();
    w.focus();
    const onLoad = () => {
      try { w.print(); } catch {}
    };
    if (w.document.readyState === "complete") onLoad();
    else w.onload = onLoad;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Mic className={`h-5 w-5 ${listening ? "text-green-600" : "text-gray-500"}`} />
          Live Transcription
          <Badge variant={listening ? "default" : "secondary"} className="ml-2">
            {listening ? "Listening" : "Idle"}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isAvailable && (
          <div className="flex items-start gap-2 text-amber-600 text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5" />
            Your browser doesn't support SpeechRecognition. Use Chrome/Edge, or connect a provider.
          </div>
        )}

        {permission === "denied" && (
          <div className="flex items-start gap-2 text-red-600 text-sm">
            <AlertCircle className="h-4 w-4 mt-0.5" />
            Mic permission denied. Allow microphone access in your browser settings and try again.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-sm text-gray-600">Language</label>
            <Select value={lang} onValueChange={setLang}>
              <SelectTrigger>
                <SelectValue placeholder="Language" />
              </SelectTrigger>
              <SelectContent>
                {LANGS.map((l) => (
                  <SelectItem key={l} value={l}>{l}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between md:justify-start md:gap-3">
            <div>
              <div className="text-sm text-gray-600">Interim results</div>
              <div className="text-xs text-gray-500">Show words as you speak</div>
            </div>
            <Switch checked={interimResults} onCheckedChange={setInterimResults} />
          </div>

          <div className="flex gap-2 justify-start md:justify-end">
            {listening ? (
              <Button variant="destructive" onClick={handleStop}>
                <Square className="h-4 w-4 mr-2" /> Stop
              </Button>
            ) : (
              <Button onClick={handleStart}>
                <Mic className="h-4 w-4 mr-2" /> Start
              </Button>
            )}
            <Button variant="outline" onClick={reset}>
              <RotateCcw className="h-4 w-4 mr-2" /> Reset
            </Button>
          </div>
        </div>

        {error && (
          <div className="text-xs text-red-600">Error: {error}</div>
        )}

        <div className="space-y-2">
          <label className="text-sm text-gray-600">Transcript</label>
          <Textarea
            value={transcript}
            onChange={() => {}}
            rows={8}
            className="resize-y"
          />
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="truncate max-w-[55%]">
              {interimTranscript && (
                <span>
                  Interim: <span className="italic text-gray-600">{interimTranscript}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleExportPdf} data-testid="export-pdf">
                <Download className="h-3.5 w-3.5 mr-1" /> Export PDF
              </Button>
              <Button variant="ghost" size="sm" onClick={handleCopy}>
                {copied ? <Check className="h-3.5 w-3.5 mr-1" /> : <ClipboardCopy className="h-3.5 w-3.5 mr-1" />}
                Copy
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
