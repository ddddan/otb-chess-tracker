'use client';

import { useState, ChangeEvent } from 'react';
import { parse }  from 'pgn-parser';

interface InputFileSelectProps {
    onSelectFile: (file: File) => void;
}

export default function InputFileSelect({ onSelectFile }: InputFileSelectProps) {
    const [errorMessage, setErrorMessage] = useState('');
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    const handlefileChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setSelectedFile(file ?? null);
        if (file && file.name.endsWith(".pgn")) {
            setErrorMessage('');
            onSelectFile(file);
        } else {
            setErrorMessage("Please select a valid PGN file.");
        }
    };

    return (
        <div className="my-3 w-full max-w-xl rounded-xl bg-white p-6 shadow-lg">
            <div className="flex items-center gap-4">
                <label htmlFor="pgnFile" className="shrink-0">Import PGN:</label>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                    <input
                        className="peer sr-only"
                        type="file"
                        id="pgnFile"
                        accept=".pgn"
                        onChange={handlefileChange}
                        aria-describedby={errorMessage ? "pgn-file-error" : undefined}
                        aria-invalid={Boolean(errorMessage)}
                    />
                    <label
                        htmlFor="pgnFile"
                        className="shrink-0 cursor-pointer rounded-md border border-gray-300 px-3 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-blue-600"
                    >
                        Choose file
                    </label>
                    <span
                        aria-live="polite"
                        title={selectedFile?.name ?? 'No file chosen'}
                        className={`ml-auto min-w-0 max-w-full truncate rounded-md bg-gray-100 px-3 py-2 text-right ${selectedFile ? 'text-black' : 'text-gray-500'}`}
                    >
                        {selectedFile?.name ?? 'No file chosen'}
                    </span>
                </div>
            </div>
            {errorMessage && <p id="pgn-file-error" className="error mt-2">{errorMessage}</p>}
        </div>
        
    );
}