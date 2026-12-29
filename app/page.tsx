'use client';

import React, { useMemo, useState } from 'react';
 
import Image from "next/image";
import InputFileSelect from "@/app/ui/InputFileSelect";
import GameTable from "@/app/ui/GameTable";
import { importPGN, filterGamesByDateRange, getGamesForPlayer, getValidGameDates, getWinLossByQuarter, getWinLossByColour, getWinLossByColourECO, getWinLossByQuarterRD } from "@/app/lib/dataProcessing";
import WinLossByQuarterChart from './ui/WinLossByQuarterChart';
import WinLossByColourChart from './ui/WinLossByColourChart';
import WinLossByColourECOChart from './ui/WinLossByColourECOChart';
import WinLossByQuarterRDChart from './ui/WinLossByQuarterRDChart';

interface PgnHeader {
  name: string;
  value: string;
}

interface ParsedGame {
  id: number;
  headers: PgnHeader[];
}

interface ResultCounts {
  wins: number;
  draws: number;
  losses: number;
}

interface ResultsByGroup {
  [group: string]: ResultCounts;
}

interface ResultsByColourECO {
  [colour: string]: ResultsByGroup;
}

export default function Home() {  
  const [hasLoadedFile, setHasLoadedFile] = useState(false);
  const [gameList, setGameList] = useState<ParsedGame[]>([]);
  const [playerName, setPlayerName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const playerNames = useMemo(() => {
    const names = new Set<string>();
    gameList.forEach(game => {
      game.headers.forEach(header => {
        if ((header.name === 'White' || header.name === 'Black') && header.value) {
          names.add(header.value);
        }
      });
    });
    return Array.from(names).sort((a, b) => a.localeCompare(b));
  }, [gameList]);
  const availableDates = useMemo(() => getValidGameDates(gameList), [gameList]);
  const dateRangeError = availableDates.length === 0
    ? ''
    : !availableDates.includes(startDate) || !availableDates.includes(endDate)
      ? 'Choose both dates from this PGN file.'
      : startDate > endDate
        ? 'Start date must be on or before end date.'
        : '';
  const playerGames = useMemo(
    () => getGamesForPlayer(gameList, playerName),
    [gameList, playerName]
  );
  const dateFilteredGames = useMemo(() => {
    const gamesToFilter = playerName ? playerGames : gameList;
    if (availableDates.length === 0) {
      return gamesToFilter;
    }
    if (dateRangeError) {
      return [];
    }
    return filterGamesByDateRange(gamesToFilter, startDate, endDate);
  }, [availableDates, dateRangeError, endDate, gameList, playerGames, playerName, startDate]);
  const winLossByQuarter = useMemo<ResultsByGroup>(
    () => getWinLossByQuarter(dateFilteredGames, playerName),
    [dateFilteredGames, playerName]
  );
  const winLossByColour = useMemo<ResultsByGroup>(
    () => getWinLossByColour(dateFilteredGames, playerName),
    [dateFilteredGames, playerName]
  );
  const winLossByColourECO = useMemo<ResultsByColourECO>(
    () => getWinLossByColourECO(dateFilteredGames, playerName),
    [dateFilteredGames, playerName]
  );
  const winLossByQuarterRD = useMemo(
    () => getWinLossByQuarterRD(dateFilteredGames, playerName),
    [dateFilteredGames, playerName]
  );

  const handleSelectFile = async (file: File) => {
    setHasLoadedFile(false);
    setGameList([]);
    setPlayerName('');
    setStartDate('');
    setEndDate('');
    const importedGames = await importPGN(file);
    const dates = getValidGameDates(importedGames);
    setGameList(importedGames);
    setStartDate(dates[0] ?? '');
    setEndDate(dates[dates.length - 1] ?? '');
    setHasLoadedFile(true);
  }



  return (
    <main className="flex min-h-screen flex-col items-center p-24">      
    <h1 className="mb-6 rounded-xl bg-white p-6 text-center text-4xl font-bold tracking-tight shadow-lg">
      OTB Chess Tracker
    </h1>
    <InputFileSelect onSelectFile={handleSelectFile} />
    {hasLoadedFile && (
      <>
      <div className="my-3 w-full max-w-xl rounded-xl bg-white p-6 shadow-lg">
        <label htmlFor="playerName" className="mb-2 block font-medium">
          Player to analyze
        </label>
        {playerNames.length > 0 ? (
          <>
            <select
              id="playerName"
              value={playerName}
              onChange={event => setPlayerName(event.target.value)}
              className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <option value="">Choose a player</option>
              {playerNames.map(name => <option key={name} value={name}>{name}</option>)}
            </select>
            <p className="mt-2 text-sm text-gray-600">
              Choose the name exactly as it appears in the PGN.
            </p>
          </>
        ) : (
          <p className="text-sm text-gray-600">No player names were found in the PGN headers.</p>
        )}
        {availableDates.length > 0 ? (
          <div className="mt-4">
            <p className="mb-2 font-medium">Date range</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="startDate" className="mb-1 block text-sm text-gray-700">Start date</label>
                <select
                  id="startDate"
                  value={startDate}
                  onChange={event => setStartDate(event.target.value)}
                  aria-invalid={Boolean(dateRangeError)}
                  aria-describedby={dateRangeError ? 'date-range-error' : 'date-range-hint'}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  {availableDates.map(date => <option key={date} value={date}>{date.replace(/-/g, '.')}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="endDate" className="mb-1 block text-sm text-gray-700">End date</label>
                <select
                  id="endDate"
                  value={endDate}
                  onChange={event => setEndDate(event.target.value)}
                  aria-invalid={Boolean(dateRangeError)}
                  aria-describedby={dateRangeError ? 'date-range-error' : 'date-range-hint'}
                  className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-600"
                >
                  {availableDates.map(date => <option key={date} value={date}>{date.replace(/-/g, '.')}</option>)}
                </select>
              </div>
            </div>
            {dateRangeError ? (
              <p id="date-range-error" role="alert" className="mt-2 text-sm text-red-600">{dateRangeError}</p>
            ) : (
              <p id="date-range-hint" className="mt-2 text-sm text-gray-600">
                Only complete, valid dates from this PGN are available.
              </p>
            )}
          </div>
        ) : (
          <p className="mt-4 text-sm text-gray-600">No complete, valid game dates were found; date filtering is unavailable.</p>
        )}
      </div>
      <GameTable gameList={dateFilteredGames} />
      </>
    )}
    {hasLoadedFile && playerName &&
      <>
      <div className="mt-4 grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
        <WinLossByQuarterChart winLossByQuarter={winLossByQuarter} />
        <WinLossByColourChart winLossByColour={winLossByColour} />
        <WinLossByColourECOChart winLossByColourECO={winLossByColourECO} colour="White" />
        <WinLossByColourECOChart winLossByColourECO={winLossByColourECO} colour="Black" />
        { /* <WinLossByQuarterRDChart winLossByQuarterRD={winLossByQuarterRD} /> */ }
      </div>
      </>
    }
    </main>
  );
}
