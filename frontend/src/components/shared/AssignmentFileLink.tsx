'use client';

import React, { useState } from 'react';
import { Download, ExternalLink } from 'lucide-react';
import { downloadAssignmentFile, isAssignmentFileReference } from '@/lib/assignmentFiles';

interface AssignmentFileLinkProps {
  fileUrl?: string;
  fileName?: string;
  label: string;
}

export default function AssignmentFileLink({ fileUrl, fileName, label }: AssignmentFileLinkProps) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  if (!fileUrl) return null;

  const isStoredFile = isAssignmentFileReference(fileUrl);
  const isExternalFile = /^https?:\/\//i.test(fileUrl);
  if (!isStoredFile && !isExternalFile) return null;

  const linkLabel = fileName ? `${label}: ${fileName}` : label;
  if (isExternalFile) {
    return (
      <a
        href={fileUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
      >
        <ExternalLink className="h-3.5 w-3.5" />
        {linkLabel}
      </a>
    );
  }

  const handleDownload = async () => {
    setErrorMessage(null);
    try {
      await downloadAssignmentFile(fileUrl);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not download this file.');
    }
  };

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleDownload}
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
      >
        <Download className="h-3.5 w-3.5" />
        {linkLabel}
      </button>
      {errorMessage && <span role="alert" className="text-[10px] text-rose-700">{errorMessage}</span>}
    </span>
  );
}
