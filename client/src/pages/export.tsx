import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/lib/api";
import {
  ArrowLeft,
  BookOpen,
  FileText,
  FileCode,
  FileJson,
  Archive,
  FileDown,
  Loader2,
  Download,
  CheckCircle2,
} from "lucide-react";

type ExportFormat = "txt-raw" | "txt-edited" | "markdown-raw" | "markdown-edited" | "json" | "zip" | "pdf";

interface ExportOption {
  id: ExportFormat;
  label: string;
  description: string;
  icon: typeof FileText;
  category: "text" | "structured" | "archive";
}

const exportOptions: ExportOption[] = [
  {
    id: "txt-edited",
    label: "Plain Text (Edited)",
    description: "Your edited transcripts as a simple text file.",
    icon: FileText,
    category: "text",
  },
  {
    id: "txt-raw",
    label: "Plain Text (Raw)",
    description: "Original unedited transcripts as a text file.",
    icon: FileText,
    category: "text",
  },
  {
    id: "markdown-edited",
    label: "Markdown (Edited)",
    description: "Formatted edited transcripts with headings and quotes.",
    icon: FileCode,
    category: "text",
  },
  {
    id: "markdown-raw",
    label: "Markdown (Raw)",
    description: "Formatted raw transcripts with headings and quotes.",
    icon: FileCode,
    category: "text",
  },
  {
    id: "json",
    label: "JSON Data",
    description: "Complete structured data including all fields and metadata.",
    icon: FileJson,
    category: "structured",
  },
  {
    id: "pdf",
    label: "PDF Legacy Book",
    description: "A beautifully formatted PDF book of your stories.",
    icon: FileDown,
    category: "structured",
  },
  {
    id: "zip",
    label: "Full Archive (ZIP)",
    description: "Everything — audio files, raw transcripts, and edited transcripts bundled together.",
    icon: Archive,
    category: "archive",
  },
];

export default function ExportPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [downloading, setDownloading] = useState<ExportFormat | null>(null);
  const [completed, setCompleted] = useState<Set<ExportFormat>>(new Set());

  const handleExport = async (format: ExportFormat) => {
    setDownloading(format);
    let result: { data?: any; error?: string };

    switch (format) {
      case "txt-raw":
        result = await api.downloadTXT("raw");
        break;
      case "txt-edited":
        result = await api.downloadTXT("edited");
        break;
      case "markdown-raw":
        result = await api.downloadMarkdown("raw");
        break;
      case "markdown-edited":
        result = await api.downloadMarkdown("edited");
        break;
      case "json":
        result = await api.downloadJSON();
        break;
      case "zip":
        result = await api.downloadZIP();
        break;
      case "pdf":
        result = await api.downloadPDF();
        break;
      default:
        result = { error: "Unknown format" };
    }

    if (result.error) {
      toast({
        title: "Export Failed",
        description: result.error,
        variant: "destructive",
      });
    } else {
      setCompleted((prev) => new Set(prev).add(format));
      toast({
        title: "Downloaded",
        description: "Your export has been downloaded.",
      });
    }

    setDownloading(null);
  };

  const categories = [
    { key: "text", label: "Text Exports", description: "Simple text files of your transcripts." },
    { key: "structured", label: "Structured Exports", description: "Formatted or data exports." },
    { key: "archive", label: "Full Archive", description: "Complete backup with audio and transcripts." },
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5]">
      <header className="border-b bg-white/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/dashboard">
              <Button variant="ghost" size="icon" className="text-muted-foreground" data-testid="button-back-dashboard">
                <ArrowLeft className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                <BookOpen className="h-5 w-5 text-primary" />
                <span className="font-display font-bold text-lg">Legacy</span>
              </div>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-slate-900 mb-2" data-testid="text-page-title">
            Export & Backup
          </h1>
          <p className="text-muted-foreground font-serif">
            Download your recordings and transcripts in multiple formats. Your data always belongs to you.
          </p>
        </div>

        {categories.map((cat) => {
          const items = exportOptions.filter((o) => o.category === cat.key);
          return (
            <div key={cat.key} className="mb-8">
              <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-1">
                {cat.label}
              </h2>
              <p className="text-xs text-muted-foreground mb-3">{cat.description}</p>
              <div className="space-y-3">
                {items.map((opt) => {
                  const Icon = opt.icon;
                  const isDownloading = downloading === opt.id;
                  const isDone = completed.has(opt.id);

                  return (
                    <div
                      key={opt.id}
                      className="bg-white rounded-lg border p-4 flex items-center justify-between gap-4"
                      data-testid={`card-export-${opt.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="shrink-0 w-10 h-10 rounded-lg bg-primary/5 flex items-center justify-center">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-medium text-sm text-slate-900">{opt.label}</h3>
                          <p className="text-xs text-muted-foreground">{opt.description}</p>
                        </div>
                      </div>
                      <Button
                        variant={isDone ? "outline" : "default"}
                        size="sm"
                        disabled={isDownloading}
                        onClick={() => handleExport(opt.id)}
                        className="gap-2 shrink-0"
                        data-testid={`button-export-${opt.id}`}
                      >
                        {isDownloading ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : isDone ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                        {isDownloading ? "Downloading..." : isDone ? "Downloaded" : "Download"}
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </main>
    </div>
  );
}
