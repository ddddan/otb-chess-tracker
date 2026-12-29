
import { useState } from 'react';
import { Tooltip } from 'react-tooltip';
import { getOpeningFromECO, headerMap, tabulateGames } from '../lib/dataProcessing';
import React from 'react';


interface GameHeader {
    name: string;
    value: string;
}

interface ParsedGame {
    id: number;
    headers: GameHeader[];
}

interface GameTableProps {
    gameList: ParsedGame[];
}

export default function GameTable({ gameList }: GameTableProps) {
    const initialGames = tabulateGames(headerMap, gameList);
    const [tabGames, setTabGames] = useState(initialGames); 
    const [isExpanded, setIsExpanded] = useState(false);

    const initialColumns = headerMap;

    return (
        <div className="game-table">
            <button
                type="button"
                aria-expanded={isExpanded}
                aria-controls="game-table-content"
                onClick={() => setIsExpanded(expanded => !expanded)}
                className="flex w-full items-center gap-2 bg-white p-3 text-left font-semibold hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
            >
                <svg
                    aria-hidden="true"
                    focusable="false"
                    viewBox="0 0 16 16"
                    className={`h-3 w-3 shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
                >
                    <path d="M5 3.5 10 8l-5 4.5z" fill="currentColor" />
                </svg>
                <span>Game Table</span>
            </button>
            <Tooltip place="right" id="eco-tooltip" />
            <div id="game-table-content" hidden={!isExpanded}>
                <table className="w-full">
                    <thead>
                        <tr>
                            {initialColumns.map((column, i) => 
                                <th key={i} className={column.isName ? 'name': ''}>{column.name}</th>                        
                            )} 
                        </tr>
                    </thead>
                    <tbody>
                        {tabGames.map(game => 
                            <tr key={game.id}>
                                {game.tags.map((tag, i) => 
                                    <React.Fragment key={i}>
                                        { headerMap[i].name === "ECO" ?
                                        <td 
                                            key={i} 
                                            className={headerMap[i].isName ? 'name' : ''}
                                            data-tooltip-id="eco-tooltip" 
                                            data-tooltip-content={tag + ': ' + game.opening}>
                                                {tag}                                
                                        </td>
                                        : 
                                        <td 
                                        key={i} 
                                        className={headerMap[i].isName ? 'name' : ''}>
                                                {tag}                                
                                        </td>
                                        }
                                    </React.Fragment>                                      
                                )}
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>

    );

}