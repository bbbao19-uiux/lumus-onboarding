import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, Star, Lock, Unlock, Bell, ChevronRight, Zap, Shield, Wifi, Palette } from "lucide-react";

// ── Isometric math ─────────────────────────────────────────────────────────────

const TW = 68, TH = 34;
const OX = 560, OY = 58;
const VW = 1160, VH = 600;
const GRID_W = 19, GRID_H = 13;

function iso(gx: number, gy: number, gz = 0) {
  return { x: OX + (gx - gy) * (TW / 2), y: OY + (gx + gy) * (TH / 2) - gz * TH };
}
function pt(gx: number, gy: number, gz = 0) {
  const { x, y } = iso(gx, gy, gz);
  return `${x.toFixed(1)},${y.toFixed(1)}`;
}
function pp(...ps: string[]) { return ps.join(" "); }

function screenToGrid(sx: number, sy: number) {
  return { gx: (sx - OX) / TW + (sy - OY) / TH, gy: (sy - OY) / TH - (sx - OX) / TW };
}

function bTop(gx: number, gy: number, w: number, d: number, h: number) {
  return pp(pt(gx,gy,h), pt(gx+w,gy,h), pt(gx+w,gy+d,h), pt(gx,gy+d,h));
}
function bRight(gx: number, gy: number, w: number, d: number, h: number) {
  return pp(pt(gx+w,gy,0), pt(gx+w,gy,h), pt(gx+w,gy+d,h), pt(gx+w,gy+d,0));
}
function bFront(gx: number, gy: number, w: number, d: number, h: number) {
  return pp(pt(gx,gy+d,0), pt(gx,gy+d,h), pt(gx+w,gy+d,h), pt(gx+w,gy+d,0));
}

// ── Zone data ─────────────────────────────────────────────────────────────────

type ZoneId = "cabinet" | "hr" | "ops" | "comm";

const ZONES = [
  { id:"cabinet" as ZoneId, label:"Tủ tài liệu",       gx:3,   gy:2,  w:2,   d:1.5, accent:"#f59e0b" },
  { id:"hr"      as ZoneId, label:"Phòng Nhân sự",      gx:0,   gy:7,  w:6,   d:5,   accent:"#8b5cf6" },
  { id:"ops"     as ZoneId, label:"Phòng Vận hành",     gx:7.5, gy:7,  w:5.5, d:5,   accent:"#3b82f6" },
  { id:"comm"    as ZoneId, label:"Phòng Truyền thông", gx:14,  gy:6,  w:5,   d:6,   accent:"#10b981" },
];

const ZONE_TOOLTIPS: Record<ZoneId, { icon:string; desc:string; items:string[] }> = {
  cabinet: { icon:"📁", desc:"Lưu trữ và quản lý tài liệu làm việc của phòng ban.",
    items:["📄 4 tài liệu","⭐ 2 được gắn sao","🔓 2 có thể chỉnh sửa"] },
  hr: { icon:"👥", desc:"Quản lý thành viên, phân quyền và văn hóa nhóm.",
    items:["👤 4 thành viên","✅ 3 nhiệm vụ đang chờ","📊 Review hiệu suất Q2"] },
  ops: { icon:"⚙️", desc:"Giám sát hệ thống, quy trình tự động và tích hợp kỹ thuật.",
    items:["⚡ 2 workflow đang chạy","🔗 4 kết nối API","🛡️ Bảo mật: Tốt"] },
  comm: { icon:"📢", desc:"Thông báo, cập nhật nội bộ và phát thanh nhóm.",
    items:["🔔 2 chưa đọc","📺 Sprint review ngày mai","🚀 Deploy staging cần review"] },
};

// ── Characters ────────────────────────────────────────────────────────────────

interface Char { id:string; name:string; initial:string; color:string; ring:string; bodyColor:string; status:"online"|"away"|"offline" }
const CHARS: Char[] = [
  { id:"me", name:"Bạn",          initial:"Q", color:"#7c3aed", ring:"#c4b5fd", bodyColor:"#5b21b6", status:"online" },
  { id:"m1", name:"Nguyễn Văn A", initial:"A", color:"#0369a1", ring:"#7dd3fc", bodyColor:"#075985", status:"online" },
  { id:"m2", name:"Trần Thị B",   initial:"B", color:"#065f46", ring:"#6ee7b7", bodyColor:"#047857", status:"away"   },
];
const INIT_POS = [{ gx:8, gy:3 }, { gx:5, gy:1.5 }, { gx:12, gy:2 }];

// ── Furniture ─────────────────────────────────────────────────────────────────

function Box({ gx,gy,w,d,h,top,right,front,stroke="#ffffff08" }: {
  gx:number;gy:number;w:number;d:number;h:number;top:string;right:string;front:string;stroke?:string
}) {
  return (
    <g>
      <polygon points={bTop(gx,gy,w,d,h)}   fill={top}   stroke={stroke} strokeWidth={0.5}/>
      <polygon points={bRight(gx,gy,w,d,h)} fill={right} stroke={stroke} strokeWidth={0.4}/>
      <polygon points={bFront(gx,gy,w,d,h)} fill={front} stroke={stroke} strokeWidth={0.4}/>
    </g>
  );
}

function Desk({ gx,gy,w=1.5,d=0.9,monitor=true,tint="#1e2438" }: {gx:number;gy:number;w?:number;d?:number;monitor?:boolean;tint?:string}) {
  const h = 0.65;
  return (
    <g>
      <Box gx={gx} gy={gy} w={w} d={d} h={h} top={tint} right="#141620" front="#111320"/>
      {monitor && (
        <g>
          <Box gx={gx+w/2-0.05} gy={gy+d/2} w={0.1} d={0.05} h={h+0.55} top="#0d0e18" right="#0d0e18" front="#0d0e18"/>
          <Box gx={gx+w/2-0.45} gy={gy+d/2-0.05} w={0.9} d={0.05} h={h+0.55+0.7} top="#0a0f2a" right="#0a0f2a" front="#0a0f2a" stroke="#2a3fd8"/>
          <polygon points={bTop(gx+w/2-0.4,gy+d/2-0.05,0.8,0.05,h+0.58+0.62)} fill="#1a2a6c" opacity={0.8}/>
        </g>
      )}
    </g>
  );
}

function Chair({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={0.55} d={0.45} h={0.42} top="#23283d" right="#191d2e" front="#161a28"/>
      <Box gx={gx} gy={gy} w={0.55} d={0.09} h={1.12} top="#2a3050" right="#1e2238" front="#1a1e30"/>
    </g>
  );
}

function Plant({ gx,gy }: {gx:number;gy:number}) {
  const base = iso(gx, gy, 0.35);
  const top1 = iso(gx, gy, 1.4);
  return (
    <g>
      <Box gx={gx-0.2} gy={gy-0.2} w={0.4} d={0.4} h={0.35} top="#7c3a1a" right="#5c2810" front="#3a1804"/>
      <line x1={base.x} y1={base.y} x2={top1.x} y2={top1.y} stroke="#15803d" strokeWidth={1.8}/>
      {[[-6,-10],[6,-8],[0,-16],[9,-12],[-9,-12],[3,-5],[-3,-18]].map(([dx,dy],i)=>(
        <ellipse key={i} cx={top1.x+dx} cy={top1.y+dy} rx={5+i%3} ry={4+i%2} fill={i%2===0?"#15803d":"#16a34a"} opacity={0.95}/>
      ))}
    </g>
  );
}

function Sofa({ gx,gy,w=2.2,d=0.85 }: {gx:number;gy:number;w?:number;d?:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={w} d={d} h={0.5} top="#2d2250" right="#1e163a" front="#180f30"/>
      <Box gx={gx} gy={gy} w={w} d={0.12} h={1.25} top="#3d2d6e" right="#28195a" front="#1c1040"/>
      {[[gx,gy],[gx+w-0.15,gy]].map(([ax,ay],i) => (
        <g key={i}><Box gx={ax} gy={ay} w={0.15} d={d} h={0.85} top="#3d2d6e" right="#231448" front="#1c1040"/></g>
      ))}
    </g>
  );
}

function ConferenceTable({ gx,gy,w=3,d=1.8 }: {gx:number;gy:number;w?:number;d?:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={w} d={d} h={0.7} top="#1e2845" right="#131c30" front="#0f1728" stroke="#3b82f640"/>
      {/* Center line decoration on top */}
      <line x1={iso(gx+w/2,gy,0.71).x} y1={iso(gx+w/2,gy,0.71).y}
            x2={iso(gx+w/2,gy+d,0.71).x} y2={iso(gx+w/2,gy+d,0.71).y}
            stroke="#3b4fd840" strokeWidth={0.6}/>
      {/* Laptop */}
      <Box gx={gx+w/2-0.3} gy={gy+d/2-0.25} w={0.6} d={0.45} h={0.72} top="#0a0c18" right="#0a0c18" front="#0a0c18" stroke="#1a2a5e"/>
      <Box gx={gx+w/2-0.28} gy={gy+d/2-0.25} w={0.56} d={0.04} h={0.72+0.5} top="#0d1020" right="#0d1020" front="#0d1020" stroke="#253a8a"/>
    </g>
  );
}

function ChairsAroundTable({ gx,gy,w,d }: {gx:number;gy:number;w:number;d:number}) {
  const gap = 0.12;
  const chairs: JSX.Element[] = [];
  const count = Math.floor(w / 0.85);
  for (let i = 0; i < count; i++) {
    const cx = gx + 0.15 + i * (w / count);
    chairs.push(<Chair key={`t${i}`} gx={cx} gy={gy-gap-0.45}/>);
    chairs.push(<Chair key={`b${i}`} gx={cx} gy={gy+d+gap}/>);
  }
  return <>{chairs}</>;
}

function Whiteboard({ gx,gy }: {gx:number;gy:number}) {
  const c = iso(gx+0.75, gy, 1.5);
  return (
    <g>
      <Box gx={gx} gy={gy} w={1.5} d={0.08} h={2.2} top="#e2e8f0" right="#cbd5e1" front="#f8fafc" stroke="#94a3b840"/>
      {/* Text lines on board */}
      {[0.6,0.9,1.2,1.5,1.8].map((hz,i)=>{
        const l = iso(gx+0.15, gy+0.08, hz), r = iso(gx+1.35, gy+0.08, hz);
        return <line key={i} x1={l.x} y1={l.y} x2={r.x} y2={r.y} stroke="#94a3b8" strokeWidth={0.5} opacity={0.6}/>;
      })}
      {/* "HR" label */}
      <text x={c.x} y={c.y} textAnchor="middle" fill="#8b5cf6" fontSize={7} fontWeight="700" fontFamily="system-ui">HR</text>
    </g>
  );
}

function ServerRack({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={1.1} d={0.9} h={2.8} top="#1e293b" right="#0f172a" front="#0c1421" stroke="#33415550"/>
      {/* LED panel rows */}
      {[0.3,0.6,0.9,1.2,1.5,1.8,2.1,2.4].map((hz,i)=>{
        const led = iso(gx+1.1, gy+0.45, hz);
        return <circle key={i} cx={led.x} cy={led.y} r={1.8} fill={i%3===0?"#10b981":i%3===1?"#3b82f6":"#f59e0b"} opacity={0.9}/>;
      })}
      {/* Front slots */}
      {[0.4,0.7,1.0,1.3,1.6,1.9,2.2].map((hz,i)=>{
        const l = iso(gx+0.1,gy+0.9,hz), r = iso(gx+1.0,gy+0.9,hz);
        return <line key={i} x1={l.x} y1={l.y} x2={r.x} y2={r.y} stroke="#334155" strokeWidth={0.5}/>;
      })}
    </g>
  );
}

function LargeScreen({ gx,gy,w=3,label="DASHBOARD" }: {gx:number;gy:number;w?:number;label?:string}) {
  const c = iso(gx+w/2, gy+0.04, 1.4);
  return (
    <g>
      {/* Frame */}
      <Box gx={gx} gy={gy} w={w} d={0.08} h={2.6} top="#0a0f25" right="#050817" front="#07091c" stroke="#1d4ed860"/>
      {/* Screen glow */}
      <polygon points={pp(pt(gx+0.1,gy+0.08,0.15),pt(gx+w-0.1,gy+0.08,0.15),pt(gx+w-0.1,gy+0.08,2.4),pt(gx+0.1,gy+0.08,2.4))} fill="#1a2550" opacity={0.7}/>
      {/* Grid lines on screen */}
      {[0.6,1.0,1.4,1.8,2.2].map((hz,i)=>{
        const l=iso(gx+0.1,gy+0.08,hz), r=iso(gx+w-0.1,gy+0.08,hz);
        return <line key={i} x1={l.x} y1={l.y} x2={r.x} y2={r.y} stroke="#3b82f6" strokeWidth={0.4} opacity={0.35}/>;
      })}
      {/* Label */}
      <text x={c.x} y={c.y+2} textAnchor="middle" fill="#60a5fa" fontSize={7.5} fontWeight="700" fontFamily="system-ui" letterSpacing={1.5} opacity={0.9}>{label}</text>
    </g>
  );
}

function RoundTable({ gx,gy,r=1.1 }: {gx:number;gy:number;r?:number}) {
  const cx=gx+r, cy=gy+r;
  const c = iso(cx, cy, 0.55);
  const steps = 12;
  const topPts = Array.from({length:steps},(_,i)=>{
    const a = (i/steps)*2*Math.PI;
    return pt(cx+r*Math.cos(a), cy+r*Math.sin(a)/2, 0.55);
  });
  const botPts = Array.from({length:steps},(_,i)=>{
    const a = (i/steps)*2*Math.PI;
    return pt(cx+r*Math.cos(a), cy+r*Math.sin(a)/2, 0);
  });
  return (
    <g>
      {/* Side cylinder segments */}
      {Array.from({length:steps},(_,i)=>{
        const a1=(i/steps)*2*Math.PI, a2=((i+1)/steps)*2*Math.PI;
        if (Math.cos(a1)<0 && Math.cos(a2)<0) return null; // back half hidden
        return (
          <polygon key={i} points={pp(
            pt(cx+r*Math.cos(a1),cy+r*Math.sin(a1)/2,0),
            pt(cx+r*Math.cos(a1),cy+r*Math.sin(a1)/2,0.55),
            pt(cx+r*Math.cos(a2),cy+r*Math.sin(a2)/2,0.55),
            pt(cx+r*Math.cos(a2),cy+r*Math.sin(a2)/2,0)
          )} fill="#1e2845" stroke="#ffffff07" strokeWidth={0.3}/>
        );
      })}
      {/* Top face */}
      <polygon points={topPts.join(" ")} fill="#1e2845" stroke="#3b82f640" strokeWidth={0.6}/>
      {/* Center detail */}
      <circle cx={c.x} cy={c.y} r={6} fill="#253060" stroke="#3b4fd840" strokeWidth={0.5}/>
      {/* Chairs around table */}
      {[0,1,2,3].map(i=>{
        const a = (i/4)*2*Math.PI + Math.PI/4;
        const cgx = cx + (r+0.55)*Math.cos(a) - 0.28;
        const cgy = cy + (r+0.55)*Math.sin(a)/2 - 0.23;
        return <Chair key={i} gx={cgx} gy={cgy}/>;
      })}
    </g>
  );
}

function CameraSetup({ gx,gy }: {gx:number;gy:number}) {
  const base = iso(gx, gy, 0);
  const top1 = iso(gx, gy, 1.8);
  return (
    <g>
      {/* Tripod legs */}
      {[[-8,4],[8,4],[0,-6]].map(([dx,dy],i)=>(
        <line key={i} x1={base.x+dx} y1={base.y+dy} x2={top1.x} y2={top1.y} stroke="#374151" strokeWidth={1.2}/>
      ))}
      {/* Camera body */}
      <Box gx={gx-0.2} gy={gy-0.15} w={0.4} d={0.3} h={1.85} top="#1f2937" right="#111827" front="#0d1117" stroke="#4b556340"/>
      {/* Lens */}
      {(() => { const l = iso(gx, gy-0.15, 1.95); return <circle cx={l.x} cy={l.y} r={4} fill="#030712" stroke="#6b7280" strokeWidth={0.6}/>; })()}
      {/* Recording light */}
      {(() => { const l = iso(gx+0.15, gy-0.15, 2.1); return <circle cx={l.x} cy={l.y} r={2} fill="#ef4444" opacity={0.9}><animate attributeName="opacity" values="0.9;0.2;0.9" dur="1.2s" repeatCount="indefinite"/></circle>; })()}
    </g>
  );
}

function ReceptionDesk({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={4} d={1.5} h={1.2} top="#1e2845" right="#131c30" front="#0f1728" stroke="#3b82f660"/>
      <polygon points={pp(pt(gx+0.3,gy+1.5,0.3),pt(gx+3.7,gy+1.5,0.3),pt(gx+3.7,gy+1.5,1.0),pt(gx+0.3,gy+1.5,1.0))} fill="#1a3a6e" opacity={0.5}/>
      {(() => { const c=iso(gx+2,gy+1.5,0.75); return <text x={c.x} y={c.y+2} textAnchor="middle" fill="#3b82f6" fontSize={7} fontWeight="800" fontFamily="system-ui" letterSpacing={2} opacity={0.9}>LUMI</text>; })()}
      <Box gx={gx+1.5} gy={gy+0.2} w={1} d={0.7} h={1.2} top="#0a0c18" right="#0a0c18" front="#0a0c18" stroke="#1a2a5e"/>
      <Box gx={gx+1.5} gy={gy+0.2} w={0.95} d={0.05} h={1.2+0.55} top="#0d1020" right="#0d1020" front="#0d1020" stroke="#253a8a"/>
    </g>
  );
}

function LobbyRug({ gx,gy,w,d }: {gx:number;gy:number;w:number;d:number}) {
  return (
    <g opacity={0.45}>
      <polygon points={pp(pt(gx,gy),pt(gx+w,gy),pt(gx+w,gy+d),pt(gx,gy+d))} fill="#1e1650" stroke="#3b2d9e" strokeWidth={0.8}/>
      <polygon points={pp(pt(gx+0.3,gy+0.3),pt(gx+w-0.3,gy+0.3),pt(gx+w-0.3,gy+d-0.3),pt(gx+0.3,gy+d-0.3))} fill="none" stroke="#5b3fe0" strokeWidth={0.5}/>
    </g>
  );
}

function CoffeeTable({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <Box gx={gx} gy={gy} w={1.1} d={0.75} h={0.3} top="#1a1d2e" right="#0f111e" front="#0c0e1a" stroke="#3b4fd840"/>
      {(() => { const c=iso(gx+0.55,gy+0.38,0.31); return <><ellipse cx={c.x} cy={c.y} rx={3} ry={1.8} fill="#b45309"/><ellipse cx={c.x} cy={c.y-1.5} rx={3} ry={1.8} fill="#d97706"/></>; })()}
    </g>
  );
}

// ── Floor grid ────────────────────────────────────────────────────────────────

function FloorGrid() {
  const ROOM_AREAS = [
    { gx:0, gy:7, w:6, d:5, fill:"#1a1430" },
    { gx:7.5, gy:7, w:5.5, d:5, fill:"#0e1830" },
    { gx:14, gy:6, w:5, d:6, fill:"#0a1e18" },
  ];
  const tiles: JSX.Element[] = [];
  for (let gx = 0; gx < GRID_W; gx++) {
    for (let gy = 0; gy < GRID_H; gy++) {
      const pts = pp(pt(gx,gy), pt(gx+1,gy), pt(gx+1,gy+1), pt(gx,gy+1));
      const even = (gx + gy) % 2 === 0;
      const roomArea = ROOM_AREAS.find(r => gx >= r.gx && gx < r.gx+r.w && gy >= r.gy && gy < r.gy+r.d);
      const fill = roomArea
        ? (even ? roomArea.fill : roomArea.fill + "ee")
        : (gy < 6 ? (even ? "#191c2e" : "#1b1f32") : (even ? "#141620" : "#161829"));
      tiles.push(<polygon key={`${gx}-${gy}`} points={pts} fill={fill} stroke="#0f1117" strokeWidth={0.4}/>);
    }
  }
  return <>{tiles}</>;
}

// ── Open room ─────────────────────────────────────────────────────────────────

function OpenRoom({ zone, active, hovered, onClick, onMouseEnter, onMouseLeave, onMouseMove }: {
  zone: typeof ZONES[0]; active:boolean; hovered:boolean;
  onClick:(e:React.MouseEvent)=>void;
  onMouseEnter:(e:React.MouseEvent)=>void;
  onMouseLeave:()=>void;
  onMouseMove:(e:React.MouseEvent)=>void;
}) {
  const { gx, gy, w, d, accent } = zone;
  const isOpen = active || hovered;

  return (
    <g onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave} onMouseMove={onMouseMove}
       onClick={onClick} style={{ cursor:"pointer" }}>

      {/* Room floor tint overlay */}
      <polygon points={pp(pt(gx,gy),pt(gx+w,gy),pt(gx+w,gy+d),pt(gx,gy+d))}
        fill={accent} opacity={isOpen ? 0.1 : 0.04} style={{transition:"opacity 0.2s"}}/>

      {/* Low border wall — front side (2 visible sides only) */}
      {/* Right border wall */}
      <polygon points={bRight(gx,gy,w,d,0.22)} fill={accent} opacity={isOpen ? 0.3 : 0.12} style={{transition:"opacity 0.2s"}}/>
      <polygon points={bFront(gx,gy,w,d,0.22)} fill={accent} opacity={isOpen ? 0.22 : 0.09} style={{transition:"opacity 0.2s"}}/>

      {/* Border outline */}
      <polygon points={pp(pt(gx,gy),pt(gx+w,gy),pt(gx+w,gy+d),pt(gx,gy+d))}
        fill="none" stroke={accent} strokeWidth={isOpen ? 1.4 : 0.5} opacity={isOpen ? 0.7 : 0.2}
        style={{transition:"all 0.2s"}}/>

      {/* Room label sign — post */}
      {(() => {
        const c = iso(gx+w/2, gy, 2.5);
        const tw = zone.label.length * 5.2 + 14;
        const postB = iso(gx+w/2, gy, 0);
        const postT = iso(gx+w/2, gy, 2.2);
        return (
          <g>
            {/* Sign post */}
            <line x1={postB.x} y1={postB.y} x2={postT.x} y2={postT.y} stroke={accent} strokeWidth={0.8} opacity={0.4}/>
            {/* Sign board */}
            <rect x={c.x-tw/2} y={c.y-10} width={tw} height={18} rx={5} fill="#08090f" opacity={0.92}/>
            <rect x={c.x-tw/2} y={c.y-10} width={tw} height={18} rx={5} fill="none" stroke={active ? accent : isOpen ? accent : "#ffffff20"} strokeWidth={active ? 1.3 : 0.6} opacity={active ? 0.9 : isOpen ? 0.6 : 1}/>
            <text x={c.x} y={c.y+4} textAnchor="middle" fill={active ? accent : isOpen ? accent : "#9ca3af"}
              fontSize={9} fontWeight={active?"700":"500"} fontFamily="system-ui,sans-serif"
              style={{transition:"fill 0.2s"}}>
              {zone.label}
            </text>
          </g>
        );
      })()}

      {/* Active indicator ring */}
      {active && (() => {
        const c = iso(gx+w/2, gy+d/2, 0.05);
        return (
          <circle cx={c.x} cy={c.y} r={6} fill="none" stroke={accent} strokeWidth={1.2} opacity={0.6}>
            <animate attributeName="r" values="8;18;8" dur="2s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" repeatCount="indefinite"/>
          </circle>
        );
      })()}
    </g>
  );
}

// ── Room interiors ────────────────────────────────────────────────────────────

function HRInterior({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <Plant gx={gx+0.3} gy={gy+0.3}/>
      <Plant gx={gx+5.3} gy={gy+4.3}/>
      <Whiteboard gx={gx+0.5} gy={gy+0.1}/>
      <ConferenceTable gx={gx+1.2} gy={gy+1.8} w={3.5} d={1.8}/>
      <ChairsAroundTable gx={gx+1.2} gy={gy+1.8} w={3.5} d={1.8}/>
      <Desk gx={gx+4.8} gy={gy+0.3} w={0.9} d={0.7} monitor={false} tint="#1a1d2e"/>
      <Chair gx={gx+4.85} gy={gy+1.1}/>
    </g>
  );
}

function OpsInterior({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <LargeScreen gx={gx+0.3} gy={gy+0.1} w={3} label="SYSTEM STATUS"/>
      <ServerRack gx={gx+4.8} gy={gy+0.3}/>
      <Desk gx={gx+0.4} gy={gy+2.2} w={1.5} d={0.9} monitor={true} tint="#1a2038"/>
      <Chair gx={gx+0.55} gy={gy+3.2}/>
      <Desk gx={gx+2.5} gy={gy+2.6} w={1.5} d={0.9} monitor={true} tint="#1a2038"/>
      <Chair gx={gx+2.65} gy={gy+3.6}/>
      <Plant gx={gx+4.8} gy={gy+3.8}/>
    </g>
  );
}

function CommInterior({ gx,gy }: {gx:number;gy:number}) {
  return (
    <g>
      <LargeScreen gx={gx+0.3} gy={gy+0.1} w={3.5} label="BROADCAST"/>
      <CameraSetup gx={gx+4.3} gy={gy+0.5}/>
      <RoundTable gx={gx+0.8} gy={gy+2.5} r={1.3}/>
      <Sofa gx={gx+0.3} gy={gy+5} w={2.2} d={0.8}/>
      <Plant gx={gx+4.5} gy={gy+5}/>
    </g>
  );
}

// ── Human character ───────────────────────────────────────────────────────────

function Human({ char, isMe=false, moving=false }: {char:Char;isMe?:boolean;moving?:boolean}) {
  const isAway = char.status === "away";
  const { color:c, bodyColor:b, ring, initial } = char;
  return (
    <g opacity={isAway ? 0.65 : 1}>
      <ellipse cx={0} cy={3} rx={10} ry={4} fill="#000" opacity={0.25}/>
      {/* Legs */}
      <rect x={-4} y={5} width={3.5} height={9} rx={1.5} fill={b} opacity={0.9}/>
      <rect x={1.5} y={5} width={3.5} height={9} rx={1.5} fill={b} opacity={0.9}/>
      <ellipse cx={-2.3} cy={14} rx={3.5} ry={2} fill="#1a1a2e"/>
      <ellipse cx={3.2} cy={14} rx={3.5} ry={2} fill="#1a1a2e"/>
      {/* Body */}
      <path d="M -6,5 L 6,5 L 7,-6 L -7,-6 Z" fill={c}/>
      <path d="M -2,-6 L 0,-3 L 2,-6" fill="none" stroke="#ffffff20" strokeWidth={0.8}/>
      {/* Arms */}
      <path d="M -6,-4 L -11,2 L -10,6" stroke={b} strokeWidth={4} strokeLinecap="round" fill="none"/>
      <ellipse cx={-10} cy={6.5} rx={2.5} ry={2} fill={c} opacity={0.9}/>
      <path d="M 6,-4 L 11,2 L 10,6" stroke={b} strokeWidth={4} strokeLinecap="round" fill="none"/>
      <ellipse cx={10} cy={6.5} rx={2.5} ry={2} fill={c} opacity={0.9}/>
      {/* Neck + head */}
      <rect x={-2.5} y={-9} width={5} height={4} rx={1.5} fill={c} opacity={0.8}/>
      <circle cx={0} cy={-15} r={8} fill={c}/>
      <circle cx={0} cy={-15} r={8} fill="none" stroke={ring} strokeWidth={1.2} opacity={0.7}/>
      {/* Eyes */}
      <ellipse cx={-3} cy={-15} rx={1.5} ry={2} fill="#fff" opacity={0.9}/>
      <ellipse cx={3}  cy={-15} rx={1.5} ry={2} fill="#fff" opacity={0.9}/>
      <ellipse cx={-3} cy={-15} rx={0.8} ry={1.2} fill="#1a0830"/>
      <ellipse cx={3}  cy={-15} rx={0.8} ry={1.2} fill="#1a0830"/>
      <path d="M -2.5,-11 Q 0,-9 2.5,-11" fill="none" stroke="#ffffff55" strokeWidth={0.8}/>
      {/* Initial on shirt */}
      <text x={0} y={1} textAnchor="middle" fill="white" fontSize={6} fontWeight="700" fontFamily="system-ui" opacity={0.9}>{initial}</text>
      {/* Status dot */}
      <circle cx={6} cy={-22} r={3.5} fill={isAway?"#f59e0b":"#10b981"} stroke="#0f1117" strokeWidth={1.5}/>
      {/* Name tag */}
      {(() => {
        const name = isMe ? "Bạn" : char.name.split(" ").pop()!;
        const tw = name.length * 5.5 + 10;
        return (
          <g>
            <rect x={-tw/2} y={-32} width={tw} height={11} rx={3.5} fill="#0f1117" opacity={0.92}/>
            <rect x={-tw/2} y={-32} width={tw} height={11} rx={3.5} fill="none" stroke={ring} strokeWidth={0.8} opacity={0.8}/>
            <text x={0} y={-24} textAnchor="middle" fill={ring} fontSize={7} fontWeight="700" fontFamily="system-ui">{name}</text>
          </g>
        );
      })()}
      {/* Moving pulse */}
      {moving && isMe && (
        <circle cx={0} cy={3} r={10} fill="none" stroke={ring} strokeWidth={1} opacity={0.5}>
          <animate attributeName="r" values="10;20;10" dur="0.85s" repeatCount="indefinite"/>
          <animate attributeName="opacity" values="0.5;0;0.5" dur="0.85s" repeatCount="indefinite"/>
        </circle>
      )}
    </g>
  );
}

function ClickTarget({ x,y }: {x:number;y:number}) {
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill="none" stroke="#c4b5fd" strokeWidth={1.5} opacity={0.9}/>
      <circle cx={x} cy={y} r={14} fill="none" stroke="#c4b5fd" strokeWidth={0.6} opacity={0.4}>
        <animate attributeName="r" values="8;22;8" dur="0.75s" repeatCount="2"/>
        <animate attributeName="opacity" values="0.4;0;0.4" dur="0.75s" repeatCount="2"/>
      </circle>
      <line x1={x-9} y1={y} x2={x-3} y2={y} stroke="#c4b5fd" strokeWidth={0.8} opacity={0.8}/>
      <line x1={x+3} y1={y} x2={x+9} y2={y} stroke="#c4b5fd" strokeWidth={0.8} opacity={0.8}/>
      <line x1={x} y1={y-6} x2={x} y2={y-2} stroke="#c4b5fd" strokeWidth={0.8} opacity={0.8}/>
      <line x1={x} y1={y+2} x2={x} y2={y+6} stroke="#c4b5fd" strokeWidth={0.8} opacity={0.8}/>
    </g>
  );
}

// ── Tooltip ───────────────────────────────────────────────────────────────────

function ZoneTooltip({ zoneId, x, y }: { zoneId:ZoneId; x:number; y:number }) {
  const zone = ZONES.find(z => z.id === zoneId)!;
  const data = ZONE_TOOLTIPS[zoneId];
  return (
    <motion.div
      initial={{ opacity:0, scale:0.92, y:4 }}
      animate={{ opacity:1, scale:1, y:0 }}
      exit={{ opacity:0, scale:0.9 }}
      transition={{ duration:0.14 }}
      style={{ left: x + 14, top: Math.max(8, y - 110), pointerEvents:"none", borderColor: zone.accent + "30" }}
      className="absolute z-40 w-52 bg-[#0f1117] border rounded-xl shadow-2xl overflow-hidden"
    >
      <div className="px-3 pt-3 pb-2 border-b" style={{ borderColor: zone.accent+"20" }}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-[15px]">{data.icon}</span>
          <p className="text-[11px] font-bold text-white">{zone.label}</p>
        </div>
        <p className="text-[9px] text-[#6b7280] leading-relaxed">{data.desc}</p>
      </div>
      <div className="px-3 py-2 space-y-1">
        {data.items.map((item,i) => (
          <p key={i} className="text-[9px] text-[#9ca3af]">{item}</p>
        ))}
      </div>
      <div className="px-3 py-1.5 border-t" style={{ borderColor: zone.accent+"15" }}>
        <p className="text-[9px] font-semibold" style={{ color: zone.accent }}>Nhấn để mở →</p>
      </div>
    </motion.div>
  );
}

// ── Panels ────────────────────────────────────────────────────────────────────

function PanelShell({ title,accent,emoji,onClose,children }: { title:string;accent:string;emoji:string;onClose:()=>void;children:React.ReactNode }) {
  return (
    <motion.div initial={{x:300,opacity:0}} animate={{x:0,opacity:1}} exit={{x:300,opacity:0}}
      transition={{type:"spring",stiffness:320,damping:30}}
      className="absolute top-0 right-0 bottom-0 w-72 bg-[#0f1117] border-l flex flex-col shadow-2xl z-30"
      style={{borderColor:accent+"30"}}>
      <div className="flex items-center gap-2.5 px-4 py-3.5 border-b" style={{borderColor:accent+"25"}}>
        <span className="text-[18px]">{emoji}</span>
        <p className="text-[13px] font-semibold text-white flex-1">{title}</p>
        <button onClick={onClose} className="w-6 h-6 flex items-center justify-center rounded-lg text-[#4b5563] hover:text-white hover:bg-white/10 transition-colors"><X size={13}/></button>
      </div>
      <div className="flex-1 overflow-y-auto">{children}</div>
    </motion.div>
  );
}

const DOCS=[{name:"Retention On Platform.docx",type:"docx",updated:"Hôm nay, 9:30",starred:true,owned:true},{name:"LUMI Product Brief.md",type:"md",updated:"Hôm qua, 3:00",starred:false,owned:false},{name:"Sprint Q3 Backlog.xlsx",type:"xlsx",updated:"15/05",starred:false,owned:true},{name:"Design System v2.figma",type:"fig",updated:"14/05",starred:true,owned:false}];
const DCLR:Record<string,string>={docx:"bg-blue-500/20 text-blue-400",md:"bg-emerald-500/20 text-emerald-400",xlsx:"bg-emerald-500/20 text-emerald-400",fig:"bg-violet-500/20 text-violet-400"};

function CabinetPanel({onClose}:{onClose:()=>void}) {
  return <PanelShell title="Tủ tài liệu" accent="#f59e0b" emoji="📁" onClose={onClose}>
    <div className="p-4 space-y-2">
      {DOCS.map(d=>(
        <div key={d.name} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#1a1d2e] border border-[#ffffff08] hover:border-amber-500/20 cursor-pointer transition-colors">
          <div className={`w-7 h-7 rounded-lg flex items-center justify-center text-[9px] font-bold flex-none ${DCLR[d.type]}`}>{d.type.toUpperCase().slice(0,3)}</div>
          <div className="flex-1 min-w-0"><p className="text-[11px] font-medium text-white truncate">{d.name}</p><p className="text-[9px] text-[#4b5563]">{d.updated}</p></div>
          {d.starred && <Star size={10} className="text-amber-400 flex-none"/>}
          {d.owned?<Unlock size={9} className="text-emerald-400 flex-none"/>:<Lock size={9} className="text-amber-400 flex-none"/>}
        </div>
      ))}
    </div>
  </PanelShell>;
}

const MBR=[{name:"Nguyễn Văn A",role:"Designer",color:"#7c3aed",status:"online",tasks:3},{name:"Trần Thị B",role:"PM",color:"#0891b2",status:"away",tasks:5},{name:"Lê Văn C",role:"Developer",color:"#059669",status:"offline",tasks:2},{name:"Phạm Thị D",role:"QA",color:"#db2777",status:"online",tasks:4}];
function HRPanel({onClose}:{onClose:()=>void}) {
  return <PanelShell title="Phòng Nhân sự" accent="#8b5cf6" emoji="👥" onClose={onClose}>
    <div className="p-4 space-y-2">
      {MBR.map(m=>(
        <div key={m.name} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#1a1d2e] border border-[#ffffff08] hover:border-violet-500/20 cursor-pointer transition-colors">
          <div className="relative flex-none">
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold text-white" style={{background:m.color}}>{m.name.charAt(0)}</div>
            <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1a1d2e] ${m.status==="online"?"bg-emerald-400":m.status==="away"?"bg-amber-400":"bg-[#374151]"}`}/>
          </div>
          <div className="flex-1 min-w-0"><p className="text-[11px] font-semibold text-white truncate">{m.name}</p><p className="text-[9px] text-[#6b7280]">{m.role} · {m.status==="online"?"Online":m.status==="away"?"Away":"Offline"}</p></div>
          <span className="text-[9px] text-[#4b5563] bg-[#0f1117] px-1.5 py-0.5 rounded-full flex-none">{m.tasks}</span>
        </div>
      ))}
    </div>
  </PanelShell>;
}

const STGS=[{icon:Shield,label:"Quyền hạn & Truy cập",desc:"Phân quyền thành viên",value:"3 cấp độ"},{icon:Zap,label:"Tự động hóa",desc:"Quy trình đang chạy",value:"2 active"},{icon:Bell,label:"Thông báo phòng ban",desc:"Kênh nhận thông báo",value:"Zalo + Email"},{icon:Wifi,label:"Tích hợp bên ngoài",desc:"API & kết nối dịch vụ",value:"4 kết nối"},{icon:Palette,label:"Giao diện",desc:"Màu sắc & logo phòng ban",value:"Mặc định"}];
function OpsPanel({onClose}:{onClose:()=>void}) {
  return <PanelShell title="Phòng Vận hành" accent="#3b82f6" emoji="⚙️" onClose={onClose}>
    <div className="p-4 space-y-2">
      {STGS.map(s=>{const I=s.icon;return(
        <button key={s.label} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#1a1d2e] border border-[#ffffff08] hover:border-blue-500/20 transition-colors text-left">
          <div className="w-7 h-7 rounded-lg bg-blue-500/15 flex items-center justify-center flex-none"><I size={13} className="text-blue-400"/></div>
          <div className="flex-1 min-w-0"><p className="text-[11px] font-medium text-white truncate">{s.label}</p><p className="text-[9px] text-[#4b5563]">{s.desc}</p></div>
          <div className="flex items-center gap-1 flex-none"><span className="text-[9px] text-[#6b7280]">{s.value}</span><ChevronRight size={10} className="text-[#374151]"/></div>
        </button>
      );})}
    </div>
  </PanelShell>;
}

const NTFS=[{type:"urgent",title:"Deploy lên staging",msg:"Cần review trước 17:00 hôm nay",time:"10 phút trước",read:false},{type:"info",title:"Sprint review ngày mai",msg:"Nhớ chuẩn bị slide và demo",time:"1 giờ trước",read:false},{type:"system",title:"Sava AI cập nhật v2.3",msg:"Workflow engine được nâng cấp",time:"3 giờ trước",read:true},{type:"info",title:"Checkin daily 9:00 SA",msg:"Standup với team Design",time:"Hôm qua",read:true}];
function CommPanel({onClose}:{onClose:()=>void}) {
  return <PanelShell title="Phòng Truyền thông" accent="#10b981" emoji="📢" onClose={onClose}>
    <div className="p-4 space-y-2">
      {NTFS.map((n,i)=>(
        <div key={i} className={`flex items-start gap-2.5 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${n.read?"bg-[#1a1d2e] border-[#ffffff08]":"bg-[#1e2235] border-emerald-500/15"}`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-none mt-0.5 ${n.type==="urgent"?"bg-amber-500/20":n.type==="system"?"bg-emerald-500/20":"bg-blue-500/20"}`}>
            <Bell size={10} className={n.type==="urgent"?"text-amber-400":n.type==="system"?"text-emerald-400":"text-blue-400"}/>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-1">
              <p className={`text-[11px] font-medium truncate ${n.read?"text-[#9ca3af]":"text-white"}`}>{n.title}</p>
              <span className="text-[9px] text-[#4b5563] flex-none">{n.time}</span>
            </div>
            <p className="text-[10px] text-[#6b7280] truncate mt-0.5">{n.msg}</p>
          </div>
          {!n.read && <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 flex-none mt-1.5"/>}
        </div>
      ))}
    </div>
  </PanelShell>;
}

// ── Main ──────────────────────────────────────────────────────────────────────

export function WorkspacePage() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [activeZone, setActiveZone] = useState<ZoneId|null>(null);
  const [charPos, setCharPos] = useState(INIT_POS.map(p => iso(p.gx, p.gy)));
  const [meMoving, setMeMoving] = useState(false);
  const [clickTarget, setClickTarget] = useState<{x:number;y:number}|null>(null);
  const [tooltip, setTooltip] = useState<{zoneId:ZoneId;x:number;y:number}|null>(null);

  // Other chars random walk
  useEffect(() => {
    const iv = setInterval(() => {
      setCharPos(prev => prev.map((p,i) => {
        if (i === 0 || CHARS[i].status === "offline") return p;
        const gx = 0.5 + Math.random() * 17.5;
        const gy = 0.5 + Math.random() * 4.8;
        return iso(gx, gy);
      }));
    }, 4500);
    return () => clearInterval(iv);
  }, []);

  // Auto-clear click target
  useEffect(() => {
    if (!clickTarget) return;
    const t = setTimeout(() => setClickTarget(null), 1800);
    return () => clearTimeout(t);
  }, [clickTarget]);

  // SVG click → move user
  const handleSvgClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const svgX = (e.clientX - rect.left) * (VW / rect.width);
    const svgY = (e.clientY - rect.top) * (VH / rect.height);
    const { gx, gy } = screenToGrid(svgX, svgY);
    if (gx < 0 || gx > GRID_W || gy < 0 || gy > 5.8) return;
    const target = iso(gx, gy);
    setCharPos(prev => prev.map((p,i) => i===0 ? target : p));
    setClickTarget({ x:svgX, y:svgY });
    setMeMoving(true);
    setTimeout(() => setMeMoving(false), 1500);
  }, []);

  const handleZoneClick = useCallback((id: ZoneId, e: React.MouseEvent) => {
    e.stopPropagation();
    setTooltip(null);
    setActiveZone(prev => prev === id ? null : id);
  }, []);

  const getRelativePos = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    return { x: e.clientX - (rect?.left ?? 0), y: e.clientY - (rect?.top ?? 0) };
  };

  return (
    <div ref={containerRef} className="flex-1 flex flex-col h-full bg-[#08090f] overflow-hidden relative">

      {/* Legend */}
      <div className="flex-none flex items-center justify-between px-5 py-2 border-b border-[#ffffff07] bg-[#0d0e18]/90 backdrop-blur z-10">
        <div className="flex items-center gap-4">
          {CHARS.map(c=>(
            <div key={c.id} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full border border-[#ffffff10]" style={{background:c.color}}/>
              <span className="text-[10px] text-[#6b7280]">{c.name}</span>
              <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-medium ${c.status==="online"?"bg-emerald-500/15 text-emerald-400":"bg-amber-500/15 text-amber-400"}`}>
                {c.status==="online"?"Online":"Away"}
              </span>
            </div>
          ))}
        </div>
        <p className="text-[10px] text-[#374151] flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-violet-400 inline-block animate-pulse"/>
          Click sàn để di chuyển · Hover phòng để xem thông tin
        </p>
      </div>

      {/* SVG */}
      <div className="flex-1 relative overflow-auto">
        <svg ref={svgRef} viewBox={`0 0 ${VW} ${VH}`} className="w-full h-full"
          style={{background:"radial-gradient(ellipse at 50% 30%, #0e1024 0%, #070810 100%)", cursor:"crosshair"}}
          onClick={handleSvgClick}>
          <defs>
            <radialGradient id="atm" cx="50%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#1a1d40" stopOpacity="0.6"/>
              <stop offset="100%" stopColor="#070810" stopOpacity="0"/>
            </radialGradient>
          </defs>
          <ellipse cx={560} cy={180} rx={520} ry={280} fill="url(#atm)"/>

          <FloorGrid/>

          {/* ── Lobby decor ── */}
          <LobbyRug gx={5} gy={1.5} w={8} d={3}/>
          <ReceptionDesk gx={7.5} gy={0.5}/>
          <Plant gx={0.3} gy={0.3}/><Plant gx={17.8} gy={0.3}/>
          <Plant gx={0.3} gy={5.5}/><Plant gx={17.8} gy={5.5}/>
          <Desk gx={2} gy={2} w={1.5} d={0.9} monitor={true} tint="#1e2438"/>
          <Chair gx={2.3} gy={3.1}/>
          <Desk gx={4.2} gy={1.2} w={1.5} d={0.9} monitor={true} tint="#1e2438"/>
          <Chair gx={4.5} gy={2.3}/>
          <Desk gx={14} gy={1.5} w={1.5} d={0.9} monitor={true} tint="#1e2438"/>
          <Chair gx={14.3} gy={2.6}/>
          <Desk gx={16.2} gy={2.5} w={1.5} d={0.9} monitor={false} tint="#1c2235"/>
          <Chair gx={16.5} gy={3.6}/>
          <Sofa gx={5.5} gy={3.5} w={2.5} d={0.9}/>
          <Sofa gx={9.5} gy={3.5} w={2.5} d={0.9}/>
          <CoffeeTable gx={7.6} gy={3.8}/>

          {/* ── Cabinet ── */}
          <g onClick={e=>handleZoneClick("cabinet",e)}
             onMouseEnter={e=>{ e.stopPropagation(); const p=getRelativePos(e); setTooltip({zoneId:"cabinet",x:p.x,y:p.y}); }}
             onMouseMove={e=>{ e.stopPropagation(); const p=getRelativePos(e); setTooltip(t=>t?{...t,x:p.x,y:p.y}:null); }}
             onMouseLeave={()=>setTooltip(null)}
             style={{cursor:"pointer"}}>
            <Box gx={3} gy={2} w={2} d={1.5} h={2.8} top={activeZone==="cabinet"?"#a16207":"#78350f"} right="#5c2d0a" front="#3a1a04"
              stroke={activeZone==="cabinet"?"#f59e0b":"#ffffff12"}/>
            {[0.85,1.7].map((hz,i)=>{const l=iso(3,3.5,hz),r=iso(5,3.5,hz);return <line key={i} x1={l.x} y1={l.y} x2={r.x} y2={r.y} stroke="#f59e0b25" strokeWidth={0.5}/>;}) }
            {[0.45,1.25,2.05].map((hy,i)=>{const c2=iso(4,3.5,hy);return <ellipse key={i} cx={c2.x} cy={c2.y} rx={2.5} ry={1} fill="#b45309" opacity={0.8}/>;}) }
            {(()=>{const c2=iso(4,2.75,3.2);return(
              <g transform={`translate(${c2.x},${c2.y})`}>
                <rect x={-34} y={-9} width={68} height={16} rx={4} fill="#08090f" opacity={0.92}/>
                <rect x={-34} y={-9} width={68} height={16} rx={4} fill="none" stroke={activeZone==="cabinet"?"#f59e0b":"#ffffff18"} strokeWidth={activeZone==="cabinet"?1.2:0.5}/>
                <text x={0} y={3} textAnchor="middle" fill={activeZone==="cabinet"?"#f59e0b":"#9ca3af"} fontSize={9} fontFamily="system-ui">Tủ tài liệu</text>
              </g>
            );})()}
          </g>

          {/* ── Room floors + borders (rendered before furniture) ── */}
          {ZONES.slice(1).map(z=>(
            <OpenRoom key={z.id} zone={z}
              active={activeZone===z.id}
              hovered={tooltip?.zoneId===z.id}
              onClick={e=>handleZoneClick(z.id,e)}
              onMouseEnter={e=>{ e.stopPropagation(); const p=getRelativePos(e); setTooltip({zoneId:z.id,x:p.x,y:p.y}); }}
              onMouseMove={e=>{ e.stopPropagation(); const p=getRelativePos(e); setTooltip(t=>t?{...t,x:p.x,y:p.y}:null); }}
              onMouseLeave={()=>setTooltip(null)}
            />
          ))}

          {/* ── Room interior furniture ── */}
          <HRInterior   gx={0}   gy={7}/>
          <OpsInterior  gx={7.5} gy={7}/>
          <CommInterior gx={14}  gy={6}/>

          {/* ── Characters ── */}
          {CHARS.map((char,i)=>(
            <motion.g key={char.id} animate={{x:charPos[i].x, y:charPos[i].y}} transition={{duration:1.3,ease:[0.4,0,0.2,1]}}>
              <Human char={char} isMe={i===0} moving={i===0&&meMoving}/>
            </motion.g>
          ))}

          {clickTarget && <ClickTarget x={clickTarget.x} y={clickTarget.y}/>}
        </svg>

        {/* Tooltip (HTML layer) */}
        <AnimatePresence>
          {tooltip && !activeZone && (
            <ZoneTooltip key={tooltip.zoneId} zoneId={tooltip.zoneId} x={tooltip.x} y={tooltip.y}/>
          )}
        </AnimatePresence>

        {/* Panels */}
        <AnimatePresence>
          {activeZone==="cabinet" && <CabinetPanel key="c" onClose={()=>setActiveZone(null)}/>}
          {activeZone==="hr"      && <HRPanel      key="h" onClose={()=>setActiveZone(null)}/>}
          {activeZone==="ops"     && <OpsPanel     key="o" onClose={()=>setActiveZone(null)}/>}
          {activeZone==="comm"    && <CommPanel    key="n" onClose={()=>setActiveZone(null)}/>}
        </AnimatePresence>
      </div>
    </div>
  );
}
