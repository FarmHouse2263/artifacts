import React, { useState, useEffect, useCallback } from "react";
import { createRoot } from "react-dom/client";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ReferenceLine, ResponsiveContainer, BarChart, Bar, Cell
} from "recharts";

const STORAGE_KEY = "sunfood_env_monitor_v3";
const LEGACY_STORAGE_KEY = "sunfood_env_monitor_v2";
const REMOVED_YEAR_RE = /^256[2-5](-|$)/;

const readStoredValue = async (key) => {
  if (typeof window.storage?.get === "function") {
    const result = await window.storage.get(key, true);
    return result?.value ?? null;
  }
  return window.localStorage.getItem(key);
};

const writeStoredValue = async (key, value) => {
  if (typeof window.storage?.set === "function") {
    await window.storage.set(key, value, true);
    return;
  }
  window.localStorage.setItem(key, value);
};

const stripRemovedYears = (dataset) => {
  const cleaned = JSON.parse(JSON.stringify(dataset));
  Object.values(cleaned).forEach((co) => {
    Object.values(co.categories || {}).forEach((cat) => {
      cat.years = (cat.years || []).filter((yr) => !REMOVED_YEAR_RE.test(yr));
      if (REMOVED_YEAR_RE.test(cat.latestYear || "")) {
        cat.latestYear = cat.years[cat.years.length - 1] || "";
      }
      (cat.params || []).forEach((p) => {
        const nextValues = {};
        Object.entries(p.values || {}).forEach(([yr, val]) => {
          if (!REMOVED_YEAR_RE.test(yr)) nextValues[yr] = val;
        });
        p.values = nextValues;
      });
    });
  });
  return cleaned;
};

const THEMES = {
  dark: {
    label: "🌙 มืด", bg: "#0b0f1a", surface: "#141926", surface2: "#1d2538",
    border: "#2d3a52", text: "#e8edf8", muted: "#8a97b0", accent: "#4da6ff",
    success: "#3dd68c", warn: "#f5c542", danger: "#ff6b6b",
    chart: ["#4da6ff", "#a78bfa", "#3dd68c", "#f5c542", "#ff6b6b", "#fb923c", "#f472b6", "#a3e635", "#38bdf8", "#e879f9"]
  },
  light: {
    label: "☀️ สว่าง", bg: "#f0f4f8", surface: "#ffffff", surface2: "#f0f4f8",
    border: "#d1dbe8", text: "#1a2540", muted: "#607a99", accent: "#1a6fdb",
    success: "#0f9960", warn: "#c87f0a", danger: "#d93025",
    chart: ["#1a6fdb", "#7c3aed", "#0f9960", "#c87f0a", "#d93025", "#d97706", "#db2777", "#4d7c0f", "#0369a1", "#9333ea"]
  },
  eye: {
    label: "🍃 สบายตา", bg: "#16201a", surface: "#1c2b21", surface2: "#22382a",
    border: "#2e4a37", text: "#c8e8d0", muted: "#7aab87", accent: "#5ccf7e",
    success: "#7ecf5c", warn: "#dbb84a", danger: "#d97070",
    chart: ["#5ccf7e", "#9de89b", "#7ecf5c", "#dbb84a", "#d97070", "#e8b07e", "#b097e8", "#7ecfcf", "#cf7eb4", "#9ecfe8"]
  },
  warm: {
    label: "🕯️ อบอุ่น", bg: "#1a130a", surface: "#241b0e", surface2: "#2e2214",
    border: "#3f3020", text: "#f5e8cc", muted: "#b89060", accent: "#f0a030",
    success: "#90c840", warn: "#f5c030", danger: "#e07060",
    chart: ["#f0a030", "#e07060", "#90c840", "#f5c030", "#d07098", "#70b8d8", "#a088d8", "#80c890", "#f09060", "#c0d050"]
  }
};

const INITIAL_DATA = {
  SFO: {
    name: "ซันฟู้ด อินเตอร์เนชั่นแนล จำกัด",
    categories: {
      "สารเคมี": {
        years: ["2566", "2567", "2568"], latestYear: "2568",
        params: [
          { id: "sfo-c-01", dept: "PKG", location: "ยิงถุง 2", parameter: "MEK", unit: "ppm", standard: 200, values: { "2566": 0.21, "2567": 0.952, "2568": 0.174 } },
          { id: "sfo-c-02", dept: "PKG", location: "ยิงถุง 2", parameter: "Methanol", unit: "ppm", standard: null, values: { "2566": 0.56, "2567": 0.05, "2568": 0.075 } },
          { id: "sfo-c-03", dept: "PKG", location: "ยิงถุง 2", parameter: "IPA", unit: "ppm", standard: 400, values: { "2566": 0.71, "2567": 0.205, "2568": 0.115 } },
          { id: "sfo-c-04", dept: "PKG", location: "ยิงถุง 2", parameter: "Ethanol", unit: "ppm", standard: 1000, values: { "2566": 0.66, "2567": 0.05, "2568": 0.067 } },
          { id: "sfo-c-05", dept: "PKG", location: "ยิงถุง 6", parameter: "MEK", unit: "ppm", standard: 200, values: { "2566": 0.96, "2567": 0.842, "2568": 0.138 } },
          { id: "sfo-c-06", dept: "PKG", location: "ยิงถุง 6", parameter: "Methanol", unit: "ppm", standard: null, values: { "2566": 0.88, "2567": 0.05, "2568": 0.079 } },
          { id: "sfo-c-07", dept: "PKG", location: "ยิงถุง 6", parameter: "Ethanol", unit: "ppm", standard: 1000, values: { "2566": 1.21, "2567": 0.05, "2568": 0.08 } },
          { id: "sfo-c-08", dept: "LAB", location: "หน้า HOOD", parameter: "Hexane", unit: "ppm", standard: 500, values: { "2566": 0.07, "2567": 0.05, "2568": 0.095 } },
          { id: "sfo-c-09", dept: "LAB", location: "หน้า HOOD", parameter: "Acetone", unit: "ppm", standard: 1000, values: { "2566": 0.1, "2567": 0.153, "2568": 0.114 } },
          { id: "sfo-c-10", dept: "OP", location: "Compressor Room", parameter: "Ammonia", unit: "ppm", standard: 50, values: { "2566": 0.01, "2567": 0.01, "2568": 0.05 } },
          { id: "sfo-c-11", dept: "STO", location: "ห้องเก็บสารเคมี", parameter: "Phosphoric Acid", unit: "mg/m³", standard: 1, values: { "2566": 0.08, "2567": 0.01, "2568": 0.01 } },
          { id: "sfo-c-12", dept: "STO", location: "ห้องเก็บสารเคมี", parameter: "Sodium Hydroxide", unit: "mg/m³", standard: 2, values: { "2566": 0.02, "2567": 0.1, "2568": 0.081 } },
          { id: "sfo-c-13", dept: "ENG", location: "Shop EN", parameter: "Iron Oxide Fume", unit: "mg/m³", standard: null, values: { "2566": 0.14, "2567": 0.005, "2568": 0.001 } },
          { id: "sfo-c-14", dept: "ENV", location: "ห้องคลอรีน", parameter: "Chlorine", unit: "ppm", standard: 1, values: { "2566": 0.11, "2567": 0.024, "2568": 0.01 } },
        ]
      },
      "เสียง": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sfo-n-01", dept: "OP", location: "Compressor Room4", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 80, "2567": 91.8 } },
          { id: "sfo-n-02", dept: "OP", location: "Compressor Room3", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 81, "2567": 97 } },
          { id: "sfo-n-03", dept: "SAN", location: "ห้องล้างเขียง-ถาด", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 83, "2567": 71.3 } },
          { id: "sfo-n-04", dept: "SAN", location: "ห้องล้างตะกร้า", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 83, "2567": 89.6 } },
          { id: "sfo-n-05", dept: "LB", location: "Plucker", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 84, "2567": 88.5 } },
          { id: "sfo-n-06", dept: "PACK", location: "จุดเทไก่", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 81, "2567": 92.8 } },
          { id: "sfo-n-07", dept: "EVI", location: "ต้มขาซี", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 84, "2567": 92.8 } },
        ]
      },
      "ความร้อน": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sfo-h-01", dept: "SAN", location: "ห้องซักผ้า Un Clean", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 30.7, "2567": 31 } },
          { id: "sfo-h-02", dept: "SAN", location: "ห้องซักผ้า Clean", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 29.6, "2567": 29.5 } },
          { id: "sfo-h-03", dept: "LB", location: "ต้มเลือด", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 30.4, "2567": 31.4 } },
          { id: "sfo-h-04", dept: "LB", location: "Plucker", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 30.6, "2567": 31.7 } },
          { id: "sfo-h-05", dept: "ENE", location: "DG", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 31.6, "2567": 30.4 } },
          { id: "sfo-h-06", dept: "NUT", location: "ทำกับข้าว", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 31.2, "2567": 29.9 } },
        ]
      },
      "ปล่อง": {
        years: ["2566", "2567", "2568"], latestYear: "2568",
        params: [
          { id: "sfo-p-01", dept: "LAB", location: "ปล่องหมายเลข 1", parameter: "Sulfuric Acid", unit: "ppm", standard: 25, values: { "2566": 0.11, "2567": 0.01, "2568": 0.01 } },
          { id: "sfo-p-02", dept: "LAB", location: "ปล่องหมายเลข 1", parameter: "n-Hexane", unit: "ppm", standard: null, values: { "2566": 0.06, "2567": 1.364, "2568": 0.073 } },
          { id: "sfo-p-03", dept: "LAB", location: "ปล่องหมายเลข 1", parameter: "Acetone", unit: "ppm", standard: null, values: { "2566": 0.1, "2567": 0.78, "2568": 0.105 } },
          { id: "sfo-p-04", dept: "ENE", location: "Generator BioGas 380kw", parameter: "TSP", unit: "mg/m³", standard: 320, values: { "2566": 16.11, "2567": 31.66, "2568": 31.74 } },
          { id: "sfo-p-05", dept: "ENE", location: "Generator BioGas 380kw", parameter: "SO2", unit: "ppm", standard: 60, values: { "2566": 2.81, "2567": 8.11, "2568": 4.93 } },
          { id: "sfo-p-06", dept: "ENE", location: "Generator BioGas 380kw", parameter: "NOx", unit: "ppm", standard: 200, values: { "2566": 1.41, "2567": 45.62, "2568": 44.73 } },
          { id: "sfo-p-07", dept: "ENE", location: "Generator BioGas 1500kw", parameter: "TSP", unit: "mg/m³", standard: 320, values: { "2566": 12.51, "2567": 39.41, "2568": 42.23 } },
          { id: "sfo-p-08", dept: "ENE", location: "Generator BioGas 1500kw", parameter: "NOx", unit: "ppm", standard: 200, values: { "2566": 1.25, "2567": 51.66, "2568": 106.07 } },
        ]
      }
    }
  },
  SNI: {
    name: "ซันนี่ อินเตอร์ฟู้ด จำกัด",
    categories: {
      "สารเคมี": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sni-c-01", dept: "PKL", location: "ยิงถุง", parameter: "MEK", unit: "ppm", standard: 200, values: { "2566": 0.21, "2567": 0.834 } },
          { id: "sni-c-02", dept: "PKL", location: "ยิงถุง", parameter: "Methanol", unit: "ppm", standard: 200, values: { "2566": 0.18, "2567": 0.126 } },
          { id: "sni-c-03", dept: "PKL", location: "ยิงถุง", parameter: "Ethyl alcohol", unit: "ppm", standard: 1000, values: { "2566": 0.26, "2567": 0.074 } },
          { id: "sni-c-04", dept: "PKL", location: "ยิงกล่อง", parameter: "MEK", unit: "ppm", standard: 200, values: { "2566": 0.15, "2567": 1.018 } },
          { id: "sni-c-05", dept: "PKL", location: "ยิงกล่อง", parameter: "Methanol", unit: "ppm", standard: 200, values: { "2566": 0.12, "2567": 0.102 } },
          { id: "sni-c-06", dept: "PKL", location: "ยิงกล่อง", parameter: "Ethyl alcohol", unit: "ppm", standard: 1000, values: { "2566": 0.22, "2567": 0.085 } },
          { id: "sni-c-07", dept: "PKL", location: "ยิงกล่อง", parameter: "Acetone", unit: "ppm", standard: 1000, values: { "2566": 0.05, "2567": 0.246 } },
        ]
      },
      "ฝุ่น": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sni-d-01", dept: "PRC", location: "ร่อนแป้ง", parameter: "Respirable Dust", unit: "ppm", standard: 5, values: { "2566": 0.26, "2567": 0.02 } },
        ]
      },
      "ความร้อน": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sni-h-01", dept: "PRC", location: "เครื่อง Fry", parameter: "ความร้อน", unit: "°C", standard: 32, values: { "2566": 30.9, "2567": 30.5 } },
        ]
      },
      "เสียง": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sni-n-01", dept: "OP", location: "Compressor Room2", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 82, "2567": 88 } },
        ]
      },
      "ปล่อง": {
        years: ["2566", "2567"], latestYear: "2567",
        params: [
          { id: "sni-p-01", dept: "SNI", location: "Fride: ปล่องหมายเลข1", parameter: "TSP", unit: "mg/m³", standard: 400, values: { "2566": 21.773, "2567": 4 } },
          { id: "sni-p-02", dept: "SNI", location: "Fride: ปล่องหมายเลข1", parameter: "CO", unit: "ppm", standard: 870, values: { "2566": 0.01, "2567": 1 } },
          { id: "sni-p-03", dept: "SNI", location: "Hot oil", parameter: "TSP", unit: "mg/m³", standard: 240, values: { "2566": 15.61, "2567": 28.5 } },
          { id: "sni-p-04", dept: "SNI", location: "Hot oil", parameter: "SO2", unit: "ppm", standard: 950, values: { "2566": 74.43, "2567": 54 } },
          { id: "sni-p-05", dept: "SNI", location: "Hot oil", parameter: "NO2", unit: "ppm", standard: 200, values: { "2566": 133.77, "2567": 24 } },
        ]
      }
    }
  },
  SRN: {
    name: "ซันเรนเดอร์ริ่ง จำกัด",
    categories: {
      "ฝุ่น": {
        years: ["2566", "2567", "2568"], latestYear: "2568",
        params: [
          { id: "srn-d-01", dept: "SRN", location: "บริเวณ Boiler", parameter: "Total Dust", unit: "ppm", standard: 15, values: { "2566": 1.88, "2567": 0.004, "2568": 1.025 } },
          { id: "srn-d-02", dept: "SRN", location: "ห้องเก็บไม้สับ", parameter: "Respirable Dust", unit: "ppm", standard: 5, values: { "2566": 0.18, "2567": 0.008, "2568": 0.977 } },
          { id: "srn-d-03", dept: "SRN", location: "บรรจุขนไก่ป่น", parameter: "Respirable Dust", unit: "ppm", standard: 5, values: { "2566": 0.28, "2567": 0.005, "2568": 0.891 } },
        ]
      },
      "เสียง": {
        years: ["2566", "2567", "2568"], latestYear: "2568",
        params: [
          { id: "srn-n-01", dept: "SRN", location: "บริเวณ Boiler", parameter: "เสียงดัง 8hr", unit: "dBA", standard: 85, values: { "2566": 83, "2567": 84, "2568": 96 } },
          { id: "srn-n-02", dept: "SRN", location: "บรรจุขนไก่ป่น", parameter: "Noise Dose", unit: "dBA", standard: 85, values: { "2566": null, "2567": 80, "2568": 74.1 } },
        ]
      },
      "ปล่อง": {
        years: ["2566-1", "2566-2", "2567-1", "2567-2", "2568-1", "2568-2"], latestYear: "2568-2",
        params: [
          { id: "srn-p-01", dept: "SRN", location: "Boiler No.1 (10TON)", parameter: "ความทึบแสง", unit: "%", standard: 10, values: { "2566-1": 5, "2566-2": 5, "2567-1": 5, "2567-2": 5.79, "2568-1": 85.79, "2568-2": 5.8 } },
          { id: "srn-p-02", dept: "SRN", location: "Boiler No.1 (10TON)", parameter: "TSP", unit: "mg/m³", standard: 320, values: { "2566-1": 19.61, "2566-2": 32.71, "2567-1": 48.76, "2567-2": 51.66, "2568-1": 56.24, "2568-2": 118.68 } },
          { id: "srn-p-03", dept: "SRN", location: "Boiler No.1 (10TON)", parameter: "SO2", unit: "ppm", standard: 60, values: { "2566-1": 8.11, "2566-2": 0.01, "2567-1": 5.35, "2567-2": 7.93, "2568-1": 0.01, "2568-2": 22.51 } },
          { id: "srn-p-04", dept: "SRN", location: "Boiler No.1 (10TON)", parameter: "NO2", unit: "ppm", standard: 200, values: { "2566-1": 15.62, "2566-2": 10.32, "2567-1": 32.08, "2567-2": 89.85, "2568-1": 160.08, "2568-2": 84.41 } },
          { id: "srn-p-05", dept: "SRN", location: "Boiler No.1 (10TON)", parameter: "CO", unit: "ppm", standard: 690, values: { "2566-1": 481.03, "2566-2": 419.75, "2567-1": 481.15, "2567-2": 414.89, "2568-1": 263.55, "2568-2": 478.34 } },
          { id: "srn-p-06", dept: "SRN", location: "Boiler No.2 (18TON)", parameter: "TSP", unit: "mg/m³", standard: 320, values: { "2566-1": 28.11, "2566-2": 26.11, "2567-1": 18.12, "2567-2": 19.11, "2568-1": 48.56, "2568-2": 57.09 } },
          { id: "srn-p-07", dept: "SRN", location: "Boiler No.2 (18TON)", parameter: "SO2", unit: "ppm", standard: 60, values: { "2566-1": 12.11, "2566-2": 1.74, "2567-1": 6.32, "2567-2": 0.01, "2568-1": 0.01, "2568-2": 2.87 } },
          { id: "srn-p-08", dept: "SRN", location: "Boiler No.2 (18TON)", parameter: "NO2", unit: "ppm", standard: 200, values: { "2566-1": 80.39, "2566-2": 103.21, "2567-1": 78.98, "2567-2": 117.73, "2568-1": 115.67, "2568-2": 43.08 } },
          { id: "srn-p-09", dept: "SRN", location: "Boiler No.2 (18TON)", parameter: "CO", unit: "ppm", standard: 690, values: { "2566-1": 422.02, "2566-2": 558.96, "2567-1": 123.2, "2567-2": 74.35, "2568-1": 260.26, "2568-2": 292.93 } },
        ]
      }
    }
  }
};

export default function EnvDashboard() {
  const [theme, setTheme] = useState("dark");
  const [company, setCompany] = useState("SFO");
  const [category, setCategory] = useState("สารเคมี");
  const [data, setData] = useState(INITIAL_DATA);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [viewMode, setViewMode] = useState("both");
  const [showLatest, setShowLatest] = useState(false);
  const [showAddParam, setShowAddParam] = useState(false);
  const [showAddYear, setShowAddYear] = useState(false);
  const [editCell, setEditCell] = useState(null);
  const [editVal, setEditVal] = useState("");
  const [latestInputs, setLatestInputs] = useState({});
  const [newYear, setNewYear] = useState("");
  const [addForm, setAddForm] = useState({ dept: "", location: "", parameter: "", unit: "", standard: "" });
  const [syncStatus, setSyncStatus] = useState("local");
  const [lastSync, setLastSync] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const t = THEMES[theme];
  const companyInfo = data[company];
  const availableCats = Object.keys(companyInfo?.categories || {});
  const catData = companyInfo?.categories[category];
  const params = catData?.params || [];
  const years = catData?.years || [];
  const latestYear = catData?.latestYear || years[years.length - 1];
  const getColor = (p) => t.chart[params.indexOf(p) % t.chart.length];

  useEffect(() => {
    const cats = Object.keys(data[company]?.categories || {});
    if (!cats.includes(category)) setCategory(cats[0] || "");
  }, [company]);

  useEffect(() => {
    setSelectedIds(new Set(params.slice(0, Math.min(5, params.length)).map(p => p.id)));
    setLatestInputs({});
  }, [company, category]);

  useEffect(() => {
    const load = async () => {
      try {
        const stored = await readStoredValue(STORAGE_KEY);
        if (stored) {
          setData(stripRemovedYears(JSON.parse(stored)));
          setSyncStatus(typeof window.storage?.get === "function" ? "ok" : "local");
          setLastSync(new Date());
          return;
        }
        const legacy = await readStoredValue(LEGACY_STORAGE_KEY);
        if (legacy) {
          const migrated = stripRemovedYears(JSON.parse(legacy));
          setData(migrated);
          await writeStoredValue(STORAGE_KEY, JSON.stringify(migrated));
          setSyncStatus(typeof window.storage?.set === "function" ? "ok" : "local");
          setLastSync(new Date());
        }
      } catch (e) { setSyncStatus("local"); }
    };
    load();
    const iv = setInterval(load, 3000);
    return () => clearInterval(iv);
  }, []);

  const save = useCallback(async (nd) => {
    setData(nd);
    try {
      await writeStoredValue(STORAGE_KEY, JSON.stringify(nd));
      setSyncStatus(typeof window.storage?.set === "function" ? "ok" : "local");
      setLastSync(new Date());
    } catch (e) { setSyncStatus("local"); }
  }, []);

  const selParams = params.filter(p => selectedIds.has(p.id));
  const chartData = years.map(yr => {
    const row = { year: yr };
    selParams.forEach(p => { row[p.id] = p.values[yr] ?? null; });
    return row;
  });

  const exceedCount = params.filter(p => {
    const v = p.values[latestYear];
    return p.standard !== null && v !== null && v > p.standard;
  }).length;

  const isExc = (val, std) => val !== null && val !== undefined && std !== null && val > std;
  const isPass = (val, std) => val !== null && val !== undefined && std !== null && val <= std;

  const startEdit = (paramId, yr) => {
    const p = params.find(x => x.id === paramId);
    setEditCell({ paramId, yr });
    setEditVal(p?.values[yr] != null ? String(p.values[yr]) : "");
  };

  const commitEdit = () => {
    if (!editCell) return;
    const { paramId, yr } = editCell;
    const n = parseFloat(editVal);
    const nd = JSON.parse(JSON.stringify(data));
    const p = nd[company].categories[category].params.find(x => x.id === paramId);
    if (p) p.values[yr] = editVal.trim() === "" ? null : (isNaN(n) ? null : n);
    save(nd);
    setEditCell(null);
  };

  const applyLatest = () => {
    const nd = JSON.parse(JSON.stringify(data));
    nd[company].categories[category].params.forEach(p => {
      const v = latestInputs[p.id];
      if (v !== undefined && v !== "") {
        const n = parseFloat(v);
        p.values[latestYear] = isNaN(n) ? null : n;
      }
    });
    save(nd);
    setLatestInputs({});
    setShowLatest(false);
  };

  const doAddYear = () => {
    const yr = newYear.trim();
    if (!yr || years.includes(yr)) return;
    const nd = JSON.parse(JSON.stringify(data));
    const cat = nd[company].categories[category];
    cat.years.push(yr);
    cat.latestYear = yr;
    cat.params.forEach(p => { if (!(yr in p.values)) p.values[yr] = null; });
    save(nd);
    setNewYear("");
    setShowAddYear(false);
  };

  const doAddParam = () => {
    if (!addForm.parameter) return;
    const nd = JSON.parse(JSON.stringify(data));
    const cat = nd[company].categories[category];
    const id = `custom-${Date.now()}`;
    const vals = {};
    years.forEach(yr => { vals[yr] = null; });
    const std = parseFloat(addForm.standard);
    cat.params.push({ id, dept: addForm.dept, location: addForm.location, parameter: addForm.parameter, unit: addForm.unit, standard: isNaN(std) ? null : std, values: vals });
    save(nd);
    setAddForm({ dept: "", location: "", parameter: "", unit: "", standard: "" });
    setShowAddParam(false);
  };

  const doDelete = (paramId) => {
    const nd = JSON.parse(JSON.stringify(data));
    nd[company].categories[category].params = nd[company].categories[category].params.filter(p => p.id !== paramId);
    save(nd);
    setSelectedIds(prev => { const s = new Set(prev); s.delete(paramId); return s; });
    setConfirmDelete(null);
  };

  const resetData = () => {
    save(JSON.parse(JSON.stringify(INITIAL_DATA)));
  };

  const css = `
    @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Thai:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
    *{box-sizing:border-box;margin:0;padding:0;}
    body{font-family:'Noto Sans Thai',sans-serif;}
    ::-webkit-scrollbar{width:5px;height:5px;}
    ::-webkit-scrollbar-track{background:${t.bg};}
    ::-webkit-scrollbar-thumb{background:${t.border};border-radius:3px;}
    .btn{display:inline-flex;align-items:center;gap:6px;padding:7px 14px;border-radius:7px;border:none;cursor:pointer;font-size:13px;font-weight:500;font-family:inherit;transition:opacity .15s;}
    .btn:hover{opacity:.85;}
    .btn-accent{background:${t.accent};color:#000;}
    .btn-ghost{background:transparent;color:${t.muted};border:1px solid ${t.border};}
    .btn-ghost:hover{background:${t.surface2};color:${t.text};}
    .btn-danger{background:${t.danger}22;color:${t.danger};border:1px solid ${t.danger}44;}
    .tab{padding:7px 16px;border-radius:7px;border:1px solid transparent;cursor:pointer;font-size:13px;font-weight:500;font-family:inherit;transition:all .15s;}
    .tab-active{background:${t.accent}22;border-color:${t.accent};color:${t.accent};}
    .tab-inactive{background:transparent;color:${t.muted};}
    .tab-inactive:hover{background:${t.surface2};color:${t.text};}
    .cell-edit{background:${t.surface2};border:none;outline:1px solid ${t.accent};color:${t.text};font-family:'IBM Plex Mono',monospace;font-size:12px;padding:3px 6px;border-radius:4px;width:72px;text-align:center;}
    .param-chip{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:20px;border:1.5px solid;cursor:pointer;font-size:12px;font-weight:500;transition:all .15s;}
    .input-field{background:${t.surface2};border:1px solid ${t.border};color:${t.text};border-radius:6px;padding:8px 11px;font-size:13px;width:100%;font-family:inherit;}
    .input-field:focus{outline:1px solid ${t.accent};border-color:${t.accent};}
    .modal-overlay{position:fixed;inset:0;background:#00000090;display:flex;align-items:center;justify-content:center;z-index:100;}
    .modal{background:${t.surface};border:1px solid ${t.border};border-radius:14px;padding:26px;width:480px;max-width:95vw;max-height:90vh;overflow-y:auto;}
    .row-hover:hover{background:${t.surface2}22;}
    .card{background:${t.surface};border:1px solid ${t.border};border-radius:10px;}
  `;

  const S = {
    app: { background: t.bg, color: t.text, minHeight: "100vh", fontFamily: "'Noto Sans Thai',sans-serif" },
    header: { background: t.surface, borderBottom: `1px solid ${t.border}`, padding: "14px 24px" },
    body: { padding: "20px 24px" },
    label: { fontSize: 11, color: t.muted, marginBottom: 3, letterSpacing: 1, textTransform: "uppercase" },
    section: { background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, padding: 20, marginBottom: 18 },
    th: { padding: "9px 12px", textAlign: "left", color: t.muted, fontWeight: 500, fontSize: 12, whiteSpace: "nowrap", borderBottom: `1px solid ${t.border}` },
    td: { padding: "7px 12px", fontSize: 12, whiteSpace: "nowrap" },
  };

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: t.surface2, border: `1px solid ${t.border}`, borderRadius: 8, padding: "10px 14px", fontSize: 12 }}>
        <div style={{ fontWeight: 600, marginBottom: 6, color: t.text }}>{label}</div>
        {payload.map((item, i) => {
          const p = params.find(x => x.id === item.dataKey);
          return (
            <div key={i} style={{ color: item.stroke, marginBottom: 2 }}>
              {p?.parameter} ({p?.location}): <strong>{item.value}</strong> {p?.unit}
              {p?.standard && <span style={{ color: t.muted }}> / std:{p.standard}</span>}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div style={S.app}>
      <style>{css}</style>

      {/* HEADER */}
      <div style={S.header}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={S.label}>ระบบติดตามสภาพแวดล้อมการทำงาน</div>
            <div style={{ fontSize: 19, fontWeight: 700 }}>Environmental Monitoring Dashboard</div>
            <div style={{ fontSize: 12, color: t.muted, marginTop: 2 }}>ซันฟู้ด กรุ๊ป — ตรวจประจำปี · บันทึกข้อมูลในเบราว์เซอร์นี้</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ fontSize: 11, color: syncStatus === "ok" ? t.success : t.muted, display: "flex", alignItems: "center", gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: syncStatus === "ok" ? t.success : t.muted, display: "inline-block" }} />
              {syncStatus === "ok" ? `ซิงค์ ${lastSync?.toLocaleTimeString("th") || ""}` : "บันทึกในเครื่อง"}
            </div>
            <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
              {Object.entries(THEMES).map(([k, th]) => (
                <button key={k} className="tab" onClick={() => setTheme(k)}
                  style={{ padding: "5px 10px", fontSize: 11, borderRadius: 6, border: `1px solid ${theme === k ? t.accent : t.border}`, background: theme === k ? `${t.accent}22` : "transparent", color: theme === k ? t.accent : t.muted, cursor: "pointer", fontFamily: "inherit" }}>
                  {th.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div style={S.body}>
        {/* COMPANY TABS */}
        <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
          {Object.entries(data).map(([code, co]) => {
            const cats = Object.values(co.categories);
            const allExc = cats.reduce((acc, c) => acc + c.params.filter(p => {
              const v = p.values[c.latestYear]; return p.standard !== null && v !== null && v > p.standard;
            }).length, 0);
            return (
              <button key={code} className={`tab ${company === code ? "tab-active" : "tab-inactive"}`} onClick={() => setCompany(code)}>
                <span style={{ fontWeight: 700 }}>{code}</span>
                <span style={{ fontSize: 11, marginLeft: 4, opacity: .7 }}>{co.name.split(" ").slice(0, 2).join(" ")}</span>
                {allExc > 0 && <span style={{ background: t.danger, color: "#fff", borderRadius: 10, padding: "1px 6px", fontSize: 10, marginLeft: 4 }}>{allExc}</span>}
              </button>
            );
          })}
        </div>

        {/* CATEGORY TABS + CONTROLS */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {availableCats.map(cat => (
              <button key={cat} className={`tab ${category === cat ? "tab-active" : "tab-inactive"}`} onClick={() => setCategory(cat)}>{cat}</button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {["chart", "table", "both"].map(m => (
              <button key={m} className="tab" onClick={() => setViewMode(m)}
                style={{ padding: "6px 12px", fontSize: 12, border: `1px solid ${viewMode === m ? t.accent : t.border}`, background: viewMode === m ? `${t.accent}22` : "transparent", color: viewMode === m ? t.accent : t.muted, cursor: "pointer", borderRadius: 6, fontFamily: "inherit" }}>
                {m === "chart" ? "📊 กราฟ" : m === "table" ? "📋 ตาราง" : "⊞ ทั้งคู่"}
              </button>
            ))}
            <button className="btn btn-accent" onClick={() => setShowLatest(!showLatest)}>✏️ ป้อนข้อมูลปีล่าสุด</button>
            <button className="btn btn-ghost" onClick={() => setShowAddParam(true)}>+ เพิ่ม Parameter</button>
            <button className="btn btn-ghost" onClick={() => setShowAddYear(true)}>+ เพิ่มปี</button>
          </div>
        </div>

        {/* SUMMARY CARDS */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 12, marginBottom: 18 }}>
          {[
            { label: "Parameters ทั้งหมด", value: params.length, color: t.accent },
            { label: "ผ่านมาตรฐาน", value: `${params.length - exceedCount}/${params.length}`, color: t.success },
            { label: "เกินมาตรฐาน", value: exceedCount, color: exceedCount > 0 ? t.danger : t.success },
            { label: "ปีล่าสุด", value: latestYear, color: t.warn },
            { label: "จำนวนปีที่ตรวจ", value: years.length, color: t.muted },
          ].map((c, i) => (
            <div key={i} style={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, padding: "14px 16px" }}>
              <div style={{ fontSize: 11, color: t.muted, marginBottom: 5 }}>{c.label}</div>
              <div style={{ fontSize: 22, fontWeight: 700, color: c.color }}>{c.value}</div>
            </div>
          ))}
        </div>

        {/* LATEST YEAR INPUT */}
        {showLatest && (
          <div style={{ ...S.section, borderColor: t.accent, marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>✏️ ป้อนข้อมูลปีล่าสุด ({latestYear})</div>
              <button className="btn btn-ghost" onClick={() => { setShowLatest(false); setLatestInputs({}); }}>✕ ปิด</button>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(270px,1fr))", gap: 12 }}>
              {params.map(p => {
                const curVal = p.values[latestYear];
                const exc = isExc(curVal, p.standard);
                return (
                  <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, background: t.surface2, borderRadius: 8, padding: "10px 12px", border: `1px solid ${exc ? t.danger + "44" : t.border}` }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 11, color: t.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.dept} / {p.location}</div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{p.parameter}</div>
                      <div style={{ fontSize: 10, color: t.muted }}>{p.unit}{p.standard ? ` · std: ${p.standard}` : ""}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div style={{ fontSize: 10, color: exc ? t.danger : t.muted, marginBottom: 2 }}>ปัจจุบัน: {curVal ?? "-"}</div>
                      <input className="input-field" type="number" step="any" placeholder="ค่าใหม่"
                        value={latestInputs[p.id] ?? ""} onChange={e => setLatestInputs(prev => ({ ...prev, [p.id]: e.target.value }))}
                        style={{ width: 90, textAlign: "center", padding: "5px 8px" }} />
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 16 }}>
              <button className="btn btn-ghost" onClick={() => setLatestInputs({})}>ล้างข้อมูล</button>
              <button className="btn btn-accent" onClick={applyLatest}>💾 บันทึก</button>
            </div>
          </div>
        )}

        {/* PARAM SELECTOR */}
        <div style={S.section}>
          <div style={{ fontSize: 12, color: t.muted, marginBottom: 10 }}>เลือก Parameter สำหรับกราฟ (คลิกเพื่อเลือก/ยกเลิก)</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 7 }}>
            {params.map(p => {
              const sel = selectedIds.has(p.id);
              const c = getColor(p);
              const latVal = p.values[latestYear];
              const exc = isExc(latVal, p.standard);
              return (
                <button key={p.id} className="param-chip"
                  onClick={() => setSelectedIds(prev => { const s = new Set(prev); s.has(p.id) ? s.delete(p.id) : s.add(p.id); return s; })}
                  style={{ borderColor: sel ? c : t.border, background: sel ? `${c}18` : "transparent", color: sel ? c : t.muted }}>
                  {exc && <span style={{ color: t.danger, fontSize: 11 }}>⚠</span>}
                  <span>{p.parameter}</span>
                  <span style={{ fontSize: 10, opacity: .6 }}>({p.location.slice(0, 10)})</span>
                  {latVal != null && <span style={{ fontSize: 10, fontFamily: "'IBM Plex Mono',monospace", color: exc ? t.danger : t.success }}>{latVal}</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* LINE CHART */}
        {(viewMode === "chart" || viewMode === "both") && selParams.length > 0 && (
          <div style={S.section}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>📈 แนวโน้มการตรวจวัด — {company} / {category}</div>
            <ResponsiveContainer width="100%" height={340}>
              <LineChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={`${t.border}88`} />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: t.muted }} interval={years.length > 8 ? "preserveStartEnd" : 0} angle={years.length > 8 ? -30 : 0} dy={years.length > 8 ? 8 : 0} />
                <YAxis tick={{ fontSize: 11, fill: t.muted }} />
                <Tooltip content={<CustomTooltip />} />
                <Legend formatter={(val) => { const p = params.find(x => x.id === val); return p ? `${p.parameter} (${p.location})` : ""; }} wrapperStyle={{ fontSize: 11, color: t.muted }} />
                {selParams.map(p => (
                  <Line key={p.id} type="monotone" dataKey={p.id} stroke={getColor(p)} strokeWidth={2.5}
                    dot={{ r: 4, fill: getColor(p) }} activeDot={{ r: 6 }} connectNulls={false} />
                ))}
                {selParams.filter(p => p.standard !== null).map(p => (
                  <ReferenceLine key={`std-${p.id}`} y={p.standard} stroke={getColor(p)} strokeDasharray="5 3" strokeOpacity={.5}
                    label={{ value: `${p.parameter} max`, fontSize: 10, fill: getColor(p), opacity: .7 }} />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* BAR CHART - latest year */}
        {(viewMode === "chart" || viewMode === "both") && selParams.length > 0 && (
          <div style={S.section}>
            <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 14 }}>📊 ค่าปีล่าสุด ({latestYear}) vs มาตรฐาน</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={selParams.map(p => ({
                name: `${p.parameter}`,
                value: p.values[latestYear] ?? 0,
                standard: p.standard ?? null,
                color: getColor(p),
                exceed: isExc(p.values[latestYear], p.standard)
              }))} margin={{ top: 5, right: 20, left: 0, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={`${t.border}88`} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: t.muted }} angle={-20} dy={8} />
                <YAxis tick={{ fontSize: 10, fill: t.muted }} />
                <Tooltip contentStyle={{ background: t.surface2, border: `1px solid ${t.border}`, borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {selParams.map(p => (
                    <Cell key={p.id} fill={isExc(p.values[latestYear], p.standard) ? t.danger : getColor(p)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* TABLE */}
        {(viewMode === "table" || viewMode === "both") && (
          <div style={S.section}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <div style={{ fontWeight: 600, fontSize: 15 }}>📋 ตารางข้อมูล — {company} / {category}</div>
              <div style={{ fontSize: 11, color: t.muted }}>คลิกตัวเลขเพื่อแก้ไข · 🔴 เกินมาตรฐาน · 🟢 ผ่านมาตรฐาน</div>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr>
                    <th style={S.th}>แผนก</th>
                    <th style={S.th}>จุดตรวจ</th>
                    <th style={S.th}>Parameter</th>
                    <th style={S.th}>หน่วย</th>
                    <th style={{ ...S.th, textAlign: "center" }}>มาตรฐาน</th>
                    {years.map(yr => (
                      <th key={yr} style={{ ...S.th, textAlign: "center", color: yr === latestYear ? t.accent : t.muted, fontWeight: yr === latestYear ? 700 : 500 }}>
                        {yr === latestYear ? `★ ${yr}` : yr}
                      </th>
                    ))}
                    <th style={{ ...S.th, textAlign: "center" }}>จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {params.map((p, pi) => (
                    <tr key={p.id} className="row-hover" style={{ background: pi % 2 === 0 ? "transparent" : `${t.surface2}55` }}>
                      <td style={{ ...S.td, color: t.muted }}>{p.dept}</td>
                      <td style={{ ...S.td, maxWidth: 130, overflow: "hidden", textOverflow: "ellipsis" }}>{p.location}</td>
                      <td style={{ ...S.td, fontWeight: 600 }}>{p.parameter}</td>
                      <td style={{ ...S.td, color: t.muted, fontFamily: "'IBM Plex Mono',monospace" }}>{p.unit}</td>
                      <td style={{ ...S.td, textAlign: "center", color: t.warn, fontFamily: "'IBM Plex Mono',monospace" }}>{p.standard ?? '—'}</td>
                      {years.map(yr => {
                        const val = p.values[yr];
                        const editing = editCell?.paramId === p.id && editCell?.yr === yr;
                        const exc = isExc(val, p.standard);
                        const pass = isPass(val, p.standard);
                        return (
                          <td key={yr} style={{ ...S.td, textAlign: "center", background: exc ? `${t.danger}22` : pass ? `${t.success}11` : "transparent", cursor: "pointer" }}
                            onClick={() => !editing && startEdit(p.id, yr)}>
                            {editing ? (
                              <input className="cell-edit" type="number" step="any" autoFocus value={editVal}
                                onChange={e => setEditVal(e.target.value)}
                                onBlur={commitEdit}
                                onKeyDown={e => { if (e.key === "Enter") commitEdit(); if (e.key === "Escape") setEditCell(null); }} />
                            ) : (
                              <span style={{ color: exc ? t.danger : pass ? t.success : t.muted, fontFamily: "'IBM Plex Mono',monospace", fontWeight: exc ? 600 : 400 }}>
                                {val != null ? val : "—"}{exc ? " ⚠" : ""}
                              </span>
                            )}
                          </td>
                        );
                      })}
                      <td style={{ ...S.td, textAlign: "center" }}>
                        <button className="btn btn-danger" onClick={() => setConfirmDelete(p.id)} style={{ padding: "3px 10px", fontSize: 11 }}>ลบ</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* RESET */}
        <div style={{ textAlign: "center", marginTop: 10 }}>
          <button className="btn btn-ghost" onClick={() => { if (window.confirm("รีเซ็ตข้อมูลทั้งหมดเป็นค่าเริ่มต้น?")) resetData(); }} style={{ fontSize: 11, opacity: .5 }}>
            🔄 รีเซ็ตข้อมูล (ค่าเริ่มต้น)
          </button>
        </div>
      </div>

      {/* CONFIRM DELETE MODAL */}
      {confirmDelete && (
        <div className="modal-overlay" onClick={() => setConfirmDelete(null)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 360 }}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 12, color: t.danger }}>⚠️ ยืนยันการลบ</div>
            <div style={{ color: t.muted, marginBottom: 20, fontSize: 14 }}>
              คุณต้องการลบ Parameter "{params.find(p => p.id === confirmDelete)?.parameter}" ใช่หรือไม่?
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setConfirmDelete(null)}>ยกเลิก</button>
              <button className="btn btn-danger" onClick={() => doDelete(confirmDelete)}>ลบ</button>
            </div>
          </div>
        </div>
      )}

      {/* ADD YEAR MODAL */}
      {showAddYear && (
        <div className="modal-overlay" onClick={() => setShowAddYear(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>+ เพิ่มปีใหม่ — {company} / {category}</div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: t.muted, display: "block", marginBottom: 6 }}>ระบุปี (เช่น 2569, 2568-1, 2568-2)</label>
              <input className="input-field" type="text" placeholder="2569" value={newYear}
                onChange={e => setNewYear(e.target.value)} onKeyDown={e => e.key === "Enter" && doAddYear()} />
              {years.includes(newYear.trim()) && <div style={{ fontSize: 11, color: t.danger, marginTop: 5 }}>ปีนี้มีอยู่แล้ว</div>}
            </div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => setShowAddYear(false)}>ยกเลิก</button>
              <button className="btn btn-accent" onClick={doAddYear}>+ เพิ่มปี</button>
            </div>
          </div>
        </div>
      )}

      {/* ADD PARAM MODAL */}
      {showAddParam && (
        <div className="modal-overlay" onClick={() => setShowAddParam(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 16 }}>+ เพิ่ม Parameter ใหม่ — {company} / {category}</div>
            {[
              { key: "dept", label: "แผนก", placeholder: "PKG" },
              { key: "location", label: "จุดที่ตรวจ", placeholder: "ยิงถุง 2" },
              { key: "parameter", label: "Parameter *", placeholder: "MEK" },
              { key: "unit", label: "หน่วย", placeholder: "ppm" },
              { key: "standard", label: "ค่ามาตรฐาน", placeholder: "200 (ถ้ามี)" },
            ].map(f => (
              <div key={f.key} style={{ marginBottom: 12 }}>
                <label style={{ fontSize: 12, color: t.muted, display: "block", marginBottom: 5 }}>{f.label}</label>
                <input className="input-field" type={f.key === "standard" ? "number" : "text"} placeholder={f.placeholder}
                  value={addForm[f.key]} onChange={e => setAddForm(p => ({ ...p, [f.key]: e.target.value }))} />
              </div>
            ))}
            <div style={{ fontSize: 11, color: t.muted, marginBottom: 16 }}>* ค่าของปีทั้งหมดจะถูกตั้งเป็น — (ยังไม่มีข้อมูล)</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button className="btn btn-ghost" onClick={() => { setShowAddParam(false); setAddForm({ dept: "", location: "", parameter: "", unit: "", standard: "" }); }}>ยกเลิก</button>
              <button className="btn btn-accent" onClick={doAddParam} disabled={!addForm.parameter}>+ เพิ่ม Parameter</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Missing #root element");
createRoot(rootElement).render(<EnvDashboard />);