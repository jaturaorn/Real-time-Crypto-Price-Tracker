"use client";

import React, { useState, useEffect, useCallback } from "react";

interface CryptoPrice {
  id: string;
  name: string;
  symbol: string;
  priceUsd: number;
  changePercent24Hr: number;
  lastUpdated: string;
}

interface CoincapAsset {
  id: string;
  name: string;
  symbol: string;
  priceUsd: string; // API ส่งมาเป็น string
  changePercent24Hr: string; // API ส่งมาเป็น string
  // มี field อื่นๆ อีก แต่เราสนใจแค่นี้
}

const TRACKED_SYMBOLS = ["bitcoin", "ethereum", "solana", "dogecoin"];

// Utility Function
const formatPrice = (price: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: price > 1000 ? 2 : 4,
  }).format(price);

const formatChange = (change: number) => {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(change);
  return `${change > 0 ? "+" : ""}${formatted}%`;
};

export default function Home() {
  const [prices, setPrices] = useState<CryptoPrice[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<string | null>(null);

  const fetchPrices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    console.log("Fetching crypto prices...");

    try {
      const response = await fetch("https://rest.coincap.io/v3/assets", {
        headers: {
          Authorization: "Bearer " + process.env.NEXT_PUBLIC_API_KEY!,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        // จัดการเมื่อ HTTP response มีปัญหา (เช่น 404, 500)
        throw new Error(`HTTP error! สถานะ: ${response.status}`);
      }

      // กำหนด Type ของ JSON response เพื่อความปลอดภัย (Safe Type Assertion)
      const json: { data: CoincapAsset[] } = await response.json();

      // กรอง (Filter) และ แปลง (Map) ข้อมูลให้ตรงกับ Interface
      const mappedPrices: CryptoPrice[] = json.data
        // 1. กรองเฉพาะสกุลเงินที่อยู่ในรายการ TRACKED_SYMBOLS
        .filter((asset) => TRACKED_SYMBOLS.includes(asset.id))
        .map((asset) => ({
          id: asset.id,
          name: asset.name,
          symbol: asset.symbol,
          // 2. แปลงค่าที่ API ส่งมาเป็น string ให้เป็น number ด้วย parseFloat
          priceUsd: parseFloat(asset.priceUsd) || 0,
          changePercent24Hr: parseFloat(asset.changePercent24Hr) || 0,
          lastUpdated: new Date().toLocaleTimeString("en-US"),
        }));

      setPrices(mappedPrices);
      setLastFetched(
        new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    } catch (e) {
      // จัดการ Error ที่เกิดจากการ fetch หรือการประมวลผล
      console.error("Fetch Error:", e);

      // *** FALLBACK MECHANISM: หาก Fetch ล้มเหลว (มักเป็นเพราะ CORS/Network Block) ให้ใช้ Mock Data แทน ***

      // สร้าง Mock Data ที่ดูเป็นธรรมชาติและอัปเดตตามเวลาเพื่อให้ดูเหมือน 'Real-time'
      const fallbackMockData: CryptoPrice[] = TRACKED_SYMBOLS.map(
        (symbol, index) => {
          const basePrice =
            (symbol === "bitcoin" ? 40000 : symbol === "ethereum" ? 2000 : 50) *
            (1 + Math.sin(Date.now() / 300000));
          return {
            id: symbol,
            name: symbol.charAt(0).toUpperCase() + symbol.slice(1),
            symbol: symbol.slice(0, 3).toUpperCase(),
            priceUsd: basePrice + Math.random() * 50,
            changePercent24Hr:
              (index + 1) * (Math.random() * 2 * (index % 2 === 0 ? 1 : -1)),
            lastUpdated: new Date().toLocaleTimeString("en-US"),
          };
        }
      );

      setPrices(fallbackMockData);
      setLastFetched(
        new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );

      // ตั้งข้อความ Error ชัดเจน
      const errorMsg = e instanceof Error ? e.message : "Unknown error";
      setError(
        `ไม่สามารถเชื่อมต่อ API ได้ (${errorMsg}) กำลังแสดงข้อมูลจำลองเพื่อป้องกันแอปขัดข้อง (Running Mock Data).`
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
  }, [fetchPrices]);

  useEffect(() => {
    // ตั้งค่า Interval สำหรับการดึงข้อมูลซ้ำ
    const intervalId = setInterval(fetchPrices, 5 * 60000); // ดึงข้อมูลทุก 5 นาที

    // Cleanup function เพื่อล้าง Interval เมื่อ Component ถูกถอดออก
    return () => clearInterval(intervalId);
  }, [fetchPrices]);

  console.log(prices);

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4 sm:p-8 font-inter">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-extrabold text-indigo-400 mb-2">
          💰 Crypto Price Tracker
        </h1>
        <p className="text-gray-400 mb-6">
          อัปเดตราคา: {lastFetched || "กำลังเชื่อมต่อ..."}
          {isLoading && (
            <span className="ml-2 animate-pulse"> (Loading...)</span>
          )}
        </p>

        {/* แสดง Error State (ปรับให้เด่นชัดขึ้น) */}
        {error && (
          <div className="bg-red-900 border border-red-700 text-red-300 text-lg font-bold p-4 rounded-lg mb-6 shadow-md">
            ⚠️ {error}
          </div>
        )}

        {/* แสดง Loading State */}
        {isLoading && prices.length === 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="bg-gray-800 p-6 rounded-xl shadow-lg animate-pulse h-40"
              ></div>
            ))}
          </div>
        )}

        {/* ตารางแสดงผลราคา */}
        {!error && prices.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {prices.map((crypto) => (
              <div
                key={crypto.id}
                className="bg-gray-800 p-6 rounded-xl shadow-2xl border-t-4 border-indigo-500 hover:bg-gray-700 transition duration-300"
              >
                <div className="flex justify-between items-center mb-2">
                  <h2 className="text-xl font-bold text-white uppercase">
                    {crypto.name} ({crypto.symbol})
                  </h2>
                  <span
                    className={`text-sm font-semibold px-2 py-0.5 rounded-full ${
                      crypto.changePercent24Hr >= 0
                        ? "bg-green-600"
                        : "bg-red-600"
                    }`}
                  >
                    {formatChange(crypto.changePercent24Hr)}
                  </span>
                </div>

                <p className="text-4xl font-extrabold text-indigo-300 mb-4">
                  {formatPrice(crypto.priceUsd)}
                </p>

                <div className="text-xs text-gray-500 mt-2">
                  <p>อัปเดตล่าสุด: {crypto.lastUpdated}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
