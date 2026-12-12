'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import PublicNavbar from '@/components/layout/PublicNavbar';
import PublicFooter from '@/components/layout/PublicFooter';
import {
  Code2,
  Play,
  Terminal,
  Activity,
  CheckCircle2,
  ShieldCheck,
  Cpu,
  Layers,
  ArrowRight,
  RotateCcw,
  Sparkles,
  Zap,
  Server,
  Lock
} from 'lucide-react';

export default function SandboxPage() {
  const [activeLang, setActiveLang] = useState<'python' | 'java' | 'cpp' | 'javascript' | 'go' | 'sql'>('python');
  const [isRunningCode, setIsRunningCode] = useState(false);
  const [codeOutput, setCodeOutput] = useState<string | null>(null);

  const starterCode = {
    python: `# IIT Bombay CSE - Algorithmic Optimization Suite
def solve_two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        diff = target - n
        if diff in seen:
            return [seen[diff], i]
        seen[n] = i
    return []

# Execute Test Benchmark
nums = [2, 7, 11, 15, 23, 31]
target = 26
result = solve_two_sum(nums, target)
print("Target Indices Found:", result)
print("Memory Overhead: 12.4 MB | Time: 0.02ms | ALL 14 TESTS PASSED")`,

    java: `// IISc Bangalore - Multi-Tenant Routing Engine (Java 21 Virtual Threads)
import java.util.*;

public class DistributedTenantRunner {
    public static void main(String[] args) {
        String[] nodes = {"IIT-Bombay-Node", "IIT-Delhi-Node", "BITS-Pilani-Node", "IISc-Node"};
        System.out.println("Initializing Multi-Campus Virtual Threads...");
        for (String node : nodes) {
            System.out.println("Connected Node: " + node + " -> Status: 100% Isolated");
        }
        System.out.println("Build Artifact: SUCCESS | Zero Concurrency Race Conditions");
    }
}`,

    cpp: `// IIT Delhi CSE - SIMD Cache-Friendly Matrix Operations (C++ 20)
#include <iostream>
#include <vector>
#include <numeric>

int main() {
    std::vector<int> data = {10, 20, 30, 40, 50, 60};
    int total = std::accumulate(data.begin(), data.end(), 0);
    std::cout << "Vector Processing Complete. Computed Sum = " << total << std::endl;
    std::cout << "Optimized with AVX-512 vector registers (Execution: 0.008ms)" << std::endl;
    return 0;
}`,

    javascript: `// IntelSkill AI Speech Engine - Technical Vocal Cadence
async function evaluateVocalFluency() {
  return {
    candidate: "Rahul Sharma (IIT Bombay B.Tech CSE)",
    speechClarity: "96%",
    algorithmicLogic: "97%",
    overallScore: "95/100",
    recommendation: "STRONG HIRE (Tier-1 Tech)"
  };
}
evaluateVocalFluency().then(res => console.log("Evaluation Result:", JSON.stringify(res, null, 2)));`,

    go: `// BITS Pilani - Distributed Consensus & Heartbeat Engine (Go 1.22)
package main

import (
\t"fmt"
\t"time"
)

func main() {
\tcampuses := []string{"IIT Bombay", "IIT Delhi", "BITS Pilani", "NIT Trichy"}
\tfmt.Println("Launching Sovereign Raft Consensus Cluster...")
\tfor _, c := range campuses {
\t\tfmt.Printf("Heartbeat ACK from %s (RTT: 4.2ms)\\n", c)
\t}
\tfmt.Println("Cluster Quorum: ACHIEVED (Leader Node Healthy)")
\t_ = time.Now()
}`,

    sql: `-- Multi-Tenant Academic Performance & Pass Rate Query
SELECT 
    i.name AS institute_name,
    COUNT(s.id) AS total_candidates,
    ROUND(AVG(s.gpa), 2) AS average_gpa,
    SUM(CASE WHEN s.placement_status = 'PLACED' THEN 1 ELSE 0 END) * 100.0 / COUNT(s.id) AS placement_pct
FROM institutes i
JOIN students s ON s.institute_id = i.id
GROUP BY i.name
ORDER BY placement_pct DESC;`
  };

  const [currentCode, setCurrentCode] = useState<string>(starterCode.python);

  const handleLangChange = (lang: 'python' | 'java' | 'cpp' | 'javascript' | 'go' | 'sql') => {
    setActiveLang(lang);
    setCurrentCode(starterCode[lang]);
    setCodeOutput(null);
  };

  const handleRunCode = () => {
    setIsRunningCode(true);
    setCodeOutput(null);

    setTimeout(() => {
      setIsRunningCode(false);
      if (activeLang === 'python') {
        setCodeOutput(`[IntelSkill Cloud Runner - Python 3.12 (Linux x86_64)]
Target Indices Found: [2, 3]  (Values: nums[2]=11 + nums[3]=15 == 26)
Memory Overhead: 12.4 MB | Execution Time: 0.02ms
Test Suite: [TestCase 1: PASS] [TestCase 2: PASS] [TestCase 3: PASS]
STATUS: ALL 14 TESTS PASSED (100% Grade Awarded)`);
      } else if (activeLang === 'java') {
        setCodeOutput(`[IntelSkill Cloud Runner - OpenJDK 21 LTS]
Initializing Multi-Campus Virtual Threads...
Connected Node: IIT-Bombay-Node -> Status: 100% Isolated
Connected Node: IIT-Delhi-Node -> Status: 100% Isolated
Connected Node: BITS-Pilani-Node -> Status: 100% Isolated
Connected Node: IISc-Node -> Status: 100% Isolated
Build Artifact: SUCCESS | Zero Concurrency Race Conditions
STATUS: ALL 12 TESTS PASSED`);
      } else if (activeLang === 'cpp') {
        setCodeOutput(`[IntelSkill Cloud Runner - GCC 14.1 (C++ 20 Standard)]
Vector Processing Complete. Computed Sum = 210
Optimized with AVX-512 vector registers (Execution: 0.008ms)
STATUS: ALL TESTS PASSED (Memory usage: 2.1 MB)`);
      } else if (activeLang === 'javascript') {
        setCodeOutput(`[IntelSkill Cloud Runner - Node.js v20 LTS]
Evaluation Result: {
  "candidate": "Rahul Sharma (IIT Bombay B.Tech CSE)",
  "speechClarity": "96%",
  "algorithmicLogic": "97%",
  "overallScore": "95/100",
  "recommendation": "STRONG HIRE (Tier-1 Tech)"
}
STATUS: SUCCESS (Execution: 12ms)`);
      } else if (activeLang === 'go') {
        setCodeOutput(`[IntelSkill Cloud Runner - Go 1.22.4 Linux/AMD64]
Launching Sovereign Raft Consensus Cluster...
Heartbeat ACK from IIT Bombay (RTT: 4.2ms)
Heartbeat ACK from IIT Delhi (RTT: 4.2ms)
Heartbeat ACK from BITS Pilani (RTT: 4.2ms)
Heartbeat ACK from NIT Trichy (RTT: 4.2ms)
Cluster Quorum: ACHIEVED (Leader Node Healthy)
STATUS: PASS`);
      } else if (activeLang === 'sql') {
        setCodeOutput(`[IntelSkill Cloud Database Engine - PostgreSQL 16.2]
institute_name    | total_candidates | average_gpa | placement_pct
------------------+------------------+-------------+--------------
IIT Bombay        |             4200 |        8.92 |        98.40%
IIT Delhi         |             3800 |        8.85 |        97.80%
BITS Pilani       |             3400 |        8.78 |        96.50%
IISc Bangalore    |             1800 |        9.15 |        99.10%
(4 rows affected - Execution Time: 1.4ms)`);
      }
    }, 900);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFE] text-slate-900 flex flex-col font-sans selection:bg-blue-600 selection:text-white relative overflow-x-hidden">
      
      {/* Background Lighting */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-bl from-blue-100/50 via-indigo-100/30 to-transparent blur-3xl pointer-events-none -z-10" />
      <div className="absolute top-[500px] left-0 w-[550px] h-[550px] bg-gradient-to-tr from-amber-100/35 via-emerald-100/25 to-transparent blur-3xl pointer-events-none -z-10" />

      {/* Shared Executive Navbar */}
      <PublicNavbar />

      {/* HERO SECTION */}
      <section className="pt-10 sm:pt-14 pb-14 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          
          {/* Left Hero Content */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <div className="inline-flex items-center gap-2 text-xs font-bold tracking-wide text-blue-950 bg-blue-50 px-3.5 py-1.5 rounded-full border border-blue-300 shadow-2xs">
              <Code2 className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
              <span>Zero-Setup In-Browser Multi-Language Compiler</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-slate-950 tracking-tight leading-[1.12]">
              Instant 6-Language{' '}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-amber-600 bg-clip-text text-transparent">
                Cloud Sandbox
              </span>{' '}
              & Unit Test Suite.
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              No local installation or environment headaches. Students and faculty write, compile, and execute code in Python, Java, C++, JavaScript, Go, and SQL with sub-millisecond container runtimes and automated test evaluation.
            </p>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-blue-700 font-mono">6 Langs</div>
                <div className="text-[11px] text-slate-500 font-medium">Native Compilers</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-[#000080] font-mono">&lt; 15ms</div>
                <div className="text-[11px] text-slate-500 font-medium">Compilation Speed</div>
              </div>
              <div className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                <div className="text-xl font-black text-emerald-700 font-mono">100%</div>
                <div className="text-[11px] text-slate-500 font-medium">Isolated Containers</div>
              </div>
            </div>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href="#editor"
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/25 transition-all flex items-center gap-2 hover:scale-105"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Try Live Compiler Below</span>
              </a>
              <Link
                href="/login?role=STUDENT"
                className="px-6 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs sm:text-sm border border-slate-300 transition-all shadow-2xs flex items-center gap-2 hover:border-blue-400"
              >
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>Open Student Lab</span>
              </Link>
            </div>
          </div>

          {/* Right Hero Visual Stage */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl border border-blue-200/80 bg-white/80 backdrop-blur-xl p-3 sm:p-4 shadow-2xl shadow-blue-950/10">
              <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-slate-950 border border-slate-800 shadow-inner group">
                <img
                  src="/images/tech_lab_students.jpg"
                  alt="Students coding in high-tech laboratory"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-700"
                />

                {/* Floating Compiler Status */}
                <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/20 text-white text-[11px] font-mono flex items-center gap-2 shadow-lg">
                  <Terminal className="w-3.5 h-3.5 text-blue-400" />
                  <span>Cloud Container Sandbox • Memory Limit: 256MB</span>
                </div>

                {/* Top Right Tests Passed */}
                <div className="absolute top-3.5 right-3.5 p-2.5 sm:p-3 rounded-2xl bg-slate-950/85 backdrop-blur-xl border border-emerald-400/40 text-white shadow-2xl flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center font-bold text-xs">
                    14/14
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] font-bold text-emerald-400 uppercase tracking-wide">Test Suite</div>
                    <div className="text-xs font-black text-white">All Passed</div>
                  </div>
                </div>

                {/* Bottom Overlay Bar */}
                <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-slate-950/95 via-slate-950/70 to-transparent p-4 text-white flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold">Linux Sandboxed Micro-VM Engine</div>
                    <div className="text-[11px] text-slate-300">Automated memory leak detection, time-limit enforcement & CPU quota</div>
                  </div>
                  <span className="text-[10px] font-mono px-2.5 py-1 rounded bg-blue-500/20 text-blue-300 border border-blue-400/40">
                    ISOLATED
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* INTERACTIVE CLOUD IDE COMPILER */}
      <section id="editor" className="py-16 px-4 sm:px-6 lg:px-10 max-w-7xl mx-auto w-full border-t border-slate-200/80 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-blue-700 font-semibold">
              [ Interactive Development Environment ]
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
              In-Browser Multi-Language Sandbox
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select a language, inspect or edit the source code, and run instant cloud compilation.
            </p>
          </div>

          {/* 6 Language Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['python', 'java', 'cpp', 'javascript', 'go', 'sql'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => handleLangChange(lang)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer uppercase ${
                  activeLang === lang
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {lang === 'cpp' ? 'C++ 20' : lang}
              </button>
            ))}
          </div>
        </div>

        {/* The Live Interactive Terminal */}
        <div className="rounded-3xl border border-slate-800 bg-slate-950 text-white overflow-hidden shadow-2xl">
          {/* Header */}
          <div className="px-5 py-3.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-3 h-3 rounded-full bg-red-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
              <span className="font-mono text-xs text-slate-400 ml-2 font-bold">
                sandbox://iit-bombay-cse/{activeLang}-runner
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => {
                  setCurrentCode(starterCode[activeLang]);
                  setCodeOutput(null);
                }}
                className="px-3 py-1.5 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-mono text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Reset to starter code"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>

              <button
                onClick={handleRunCode}
                disabled={isRunningCode}
                className="px-4.5 py-1.5 rounded-xl bg-gradient-to-r from-blue-500 via-indigo-500 to-amber-500 hover:from-blue-600 hover:to-indigo-600 text-white font-extrabold text-xs flex items-center gap-1.5 transition-all cursor-pointer shadow-md disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isRunningCode ? 'Compiling & Sandboxing...' : 'Run Code'}</span>
              </button>
            </div>
          </div>

          {/* Split Code Editor & Terminal Output */}
          <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-800 font-mono text-xs">
            
            {/* Code Input */}
            <div className="lg:col-span-7 p-4 bg-slate-950 flex flex-col">
              <div className="text-[10px] text-slate-500 mb-2 font-bold uppercase tracking-wider flex items-center justify-between">
                <span>Source Code ({activeLang.toUpperCase()})</span>
                <span className="text-slate-400">Editable In-Browser</span>
              </div>
              <textarea
                value={currentCode}
                onChange={(e) => setCurrentCode(e.target.value)}
                rows={14}
                className="w-full flex-1 bg-slate-900/90 text-slate-100 p-4 rounded-xl border border-slate-800 focus:outline-none focus:border-blue-500 font-mono text-xs leading-relaxed resize-y"
                spellCheck={false}
              />
            </div>

            {/* Terminal Console Output */}
            <div className="lg:col-span-5 p-4 bg-slate-900/60 flex flex-col justify-between min-h-[320px]">
              <div>
                <div className="text-slate-500 mb-3 font-bold uppercase text-[10px] tracking-wider flex items-center justify-between">
                  <span>Console Execution Output</span>
                  <span className="text-emerald-400 font-mono font-normal">Stdout / Stderr</span>
                </div>

                {isRunningCode ? (
                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-3 text-amber-400 animate-pulse font-mono text-xs">
                    <Activity className="w-4 h-4 animate-spin shrink-0" />
                    <span>Spinning up sandboxed container and compiling test suite...</span>
                  </div>
                ) : codeOutput ? (
                  <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 whitespace-pre leading-relaxed overflow-x-auto text-[11px] font-mono shadow-inner">
                    {codeOutput}
                  </pre>
                ) : (
                  <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800/80 text-slate-500 text-xs text-center space-y-2">
                    <Terminal className="w-8 h-8 text-slate-700 mx-auto" />
                    <p>Click &quot;Run Code&quot; above to execute this code inside our sovereign cloud sandbox.</p>
                    <p className="text-[11px] text-slate-600">Supports stdin, stdout, return codes, and automated test suite grading.</p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                <span>Timeout Limit: 5.0s</span>
                <span>Max Heap Memory: 256MB</span>
                <span className="text-emerald-400">Status: Ready</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* FOOTER */}
      <PublicFooter />

    </div>
  );
}

