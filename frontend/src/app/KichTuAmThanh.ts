// GĐ35 F187 – âm thanh mô phỏng trang Hệ thống kích từ, tự tạo bằng Web Audio (chưa dùng ghi âm thật).
// Hai nhóm bật / tắt riêng: tiếng máy (liên tục) và thao tác, báo động. Mặc định tắt; nhớ lựa chọn trên máy.
import type { TrangThaiKT } from "./kichTuMoHinh"

export type CaiAm = { may: boolean; thaoTac: boolean; vol: number }
const KHOA = "kt-am-thanh"

export function docCaiAm(): CaiAm {
  try {
    const c = JSON.parse(localStorage.getItem(KHOA) ?? "")
    return { may: !!c.may, thaoTac: !!c.thaoTac, vol: typeof c.vol === "number" ? Math.min(1, Math.max(0, c.vol)) : 0.6 }
  } catch { return { may: false, thaoTac: false, vol: 0.6 } }
}
export function luuCaiAm(c: CaiAm) { try { localStorage.setItem(KHOA, JSON.stringify(c)) } catch { /* không lưu được thì thôi */ } }

/** độ ồn tiếng nước, rung (0..1) theo thực tế (người dùng chốt 31/12/2026):
 *  khởi động lớn, gần 100 % tốc độ êm dần; phát 0–90 MW như lúc không tải, trên 90 MW êm dần, 160–170 MW êm hẳn; dừng máy nhỏ dần */
export function doOn(s: Pick<TrangThaiKT, "toc" | "mc901" | "p" | "lenh">) {
  if (s.toc < 0.5) return 0
  // đã hòa (người dùng chốt 31/12/2026): 0–90 MW tiếng như lúc 100 % tốc độ không tải; trên 90 MW êm dần, 160–170 MW êm hẳn
  if (s.mc901) return s.p <= 90 ? 0.35 : Math.max(0.22, 0.35 - 0.13 * (s.p - 90) / 70)
  if (s.toc > 100.5) return 0.8 // tốc độ vọt sau khi cắt 901
  if (s.lenh === "dung") return 0.25 * Math.min(1, s.toc / 100)
  return s.toc < 99.5 ? 1 - 0.65 * s.toc / 100 : 0.35
}

// tốc độ định mức 250 vòng/phút (người dùng cho 31/12/2026) → 4,17 Hz; số cánh bánh xe công tác chưa có, tạm 13
// → tần số cánh khoảng 54 Hz; tiếng máy chủ yếu ở các bậc 3–8 (160–450 Hz) để loa laptop, loa máy chiếu phát được
export const VONG_DM = 250 // vòng/phút ở 100 % (150 % = 375 vòng/phút)
const F_QUAY = VONG_DM / 60, SO_CANH = 13

export class AmThanh {
  private ctx: AudioContext
  private master: GainNode; private gMay: GainNode; private gTT: GainNode
  private nhieu: AudioBuffer; private nhieuNau: AudioBuffer
  // tuabin: tiếng cánh (răng cưa), tiếng gầm (nhiễu nâu), nhịp "vù vù" theo vòng quay
  private oCanh: OscillatorNode; private oCanh2: OscillatorNode; private gCanh: GainNode
  private gGam: GainNode; private fGam: BiquadFilterNode
  private lfo: OscillatorNode; private gLfo: GainNode; private gVu: GainNode
  private gNuoc: GainNode; private fNuoc: BiquadFilterNode
  // phụ trợ: bơm dầu, van; điện: rền rotor / stator khi có kích từ
  private gPhu: GainNode; private gDien: GainNode
  // tiếng rít khi tốc độ vọt (sau khi cắt 901 lúc đang phát)
  private oRit: OscillatorNode; private fRit: BiquadFilterNode; private gRit: GainNode
  private oCoi: OscillatorNode; private gCoi: GainNode; private coiBat = false; private hen: number | null = null
  private tLach = 0

  constructor() {
    const ctx = new AudioContext(); this.ctx = ctx
    this.master = ctx.createGain(); this.master.connect(ctx.destination)
    this.gMay = ctx.createGain(); this.gMay.connect(this.master)
    this.gTT = ctx.createGain(); this.gTT.connect(this.master)
    const n = ctx.sampleRate * 2
    this.nhieu = ctx.createBuffer(1, n, ctx.sampleRate)
    this.nhieuNau = ctx.createBuffer(1, n, ctx.sampleRate)
    { const d = this.nhieu.getChannelData(0), e = this.nhieuNau.getChannelData(0); let c = 0
      for (let i = 0; i < n; i++) { d[i] = Math.random() * 2 - 1; c = (c + 0.02 * d[i]) / 1.02; e[i] = c * 3.5 } }
    const lap = (buf: AudioBuffer, toc = 1) => { const x = ctx.createBufferSource(); x.buffer = buf; x.loop = true; x.playbackRate.value = toc; x.start(); return x }
    // nhịp "vù… vù…": LFO theo vòng quay điều biên tiếng tuabin
    this.gVu = ctx.createGain(); this.gVu.gain.value = 1; this.gVu.connect(this.gMay)
    this.lfo = ctx.createOscillator(); this.lfo.frequency.value = 0.5
    this.gLfo = ctx.createGain(); this.gLfo.gain.value = 0
    this.lfo.connect(this.gLfo); this.gLfo.connect(this.gVu.gain); this.lfo.start()
    // tiếng cánh tuabin: răng cưa tần số cánh + bậc 3, lọc dải 120–700 Hz
    const fC = ctx.createBiquadFilter(); fC.type = "bandpass"; fC.frequency.value = 260; fC.Q.value = 0.7
    this.gCanh = ctx.createGain(); this.gCanh.gain.value = 0; fC.connect(this.gCanh); this.gCanh.connect(this.gVu)
    this.oCanh = ctx.createOscillator(); this.oCanh.type = "sawtooth"; this.oCanh.frequency.value = 1
    this.oCanh2 = ctx.createOscillator(); this.oCanh2.type = "square"; this.oCanh2.frequency.value = 3
    const g2 = ctx.createGain(); g2.gain.value = 0.25
    this.oCanh.connect(fC); this.oCanh2.connect(g2); g2.connect(fC); this.oCanh.start(); this.oCanh2.start()
    // tiếng gầm: nhiễu nâu lọc thấp, tần số cắt lên theo tốc độ
    this.fGam = ctx.createBiquadFilter(); this.fGam.type = "lowpass"; this.fGam.frequency.value = 200; this.fGam.Q.value = 1.2
    this.gGam = ctx.createGain(); this.gGam.gain.value = 0
    const hpG = ctx.createBiquadFilter(); hpG.type = "highpass"; hpG.frequency.value = 90 // bỏ phần quá trầm loa nhỏ không phát được
    lap(this.nhieuNau).connect(hpG); hpG.connect(this.fGam); this.fGam.connect(this.gGam); this.gGam.connect(this.gVu)
    // xoáy nước: nhiễu lọc dải, nhỏ hơn tiếng máy
    this.fNuoc = ctx.createBiquadFilter(); this.fNuoc.type = "bandpass"; this.fNuoc.frequency.value = 500; this.fNuoc.Q.value = 0.9
    this.gNuoc = ctx.createGain(); this.gNuoc.gain.value = 0
    lap(this.nhieu, 0.8).connect(this.fNuoc); this.fNuoc.connect(this.gNuoc); this.gNuoc.connect(this.gMay)
    // phụ trợ: bơm dầu (động cơ 1500 vòng/phút → 25 Hz, bậc 4–8) và tiếng van rì rào
    this.gPhu = ctx.createGain(); this.gPhu.gain.value = 0; this.gPhu.connect(this.gMay)
    { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = 25
      const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 150; f.Q.value = 1.5
      const g = ctx.createGain(); g.gain.value = 0.5; o.connect(f); f.connect(g); g.connect(this.gPhu); o.start()
      const fv = ctx.createBiquadFilter(); fv.type = "bandpass"; fv.frequency.value = 1100; fv.Q.value = 1.2
      const gv = ctx.createGain(); gv.gain.value = 0.08; lap(this.nhieu, 1.1).connect(fv); fv.connect(gv); gv.connect(this.gPhu) }
    // rền rotor / stator khi có kích từ: 100 Hz và các bậc 2, 3, 6 (nghe được trên loa nhỏ)
    this.gDien = ctx.createGain(); this.gDien.gain.value = 0; this.gDien.connect(this.gMay)
    for (const [f, a] of [[100, 0.6], [200, 1], [300, 0.7], [600, 0.25]] as const) {
      const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = a
      o.connect(g); g.connect(this.gDien); o.start()
    }
    // tiếng rít vọt tốc: răng cưa qua lọc dải hẹp, cao độ lên theo tốc độ, rung nhẹ
    this.oRit = ctx.createOscillator(); this.oRit.type = "sawtooth"; this.oRit.frequency.value = 600
    { const v = ctx.createOscillator(); v.frequency.value = 7; const gv = ctx.createGain(); gv.gain.value = 12
      v.connect(gv); gv.connect(this.oRit.frequency); v.start() }
    this.fRit = ctx.createBiquadFilter(); this.fRit.type = "bandpass"; this.fRit.frequency.value = 1200; this.fRit.Q.value = 6
    this.gRit = ctx.createGain(); this.gRit.gain.value = 0
    this.oRit.connect(this.fRit); this.fRit.connect(this.gRit); this.gRit.connect(this.gMay); this.oRit.start()
    // còi báo động
    this.oCoi = ctx.createOscillator(); this.oCoi.type = "square"; this.oCoi.frequency.value = 2400
    this.gCoi = ctx.createGain(); this.gCoi.gain.value = 0
    this.oCoi.connect(this.gCoi); this.gCoi.connect(this.gTT); this.oCoi.start()
  }

  /** gọi sau một thao tác của người dùng để trình duyệt cho phát tiếng */
  moKhoa() { if (this.ctx.state === "suspended") void this.ctx.resume() }

  datCai(c: CaiAm, dung: boolean) {
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(c.vol * 0.8, t, 0.05)
    this.gMay.gain.setTargetAtTime(c.may ? 1 : 0, t, 0.05)
    this.gTT.gain.setTargetAtTime(c.thaoTac ? 1 : 0, t, 0.05)
    this.mayBat = c.may
    if (dung || (!c.may && !c.thaoTac)) { if (this.ctx.state === "running") void this.ctx.suspend() }
    else this.moKhoa()
  }
  private mayBat = false

  /** tiếng máy theo trạng thái tổ máy */
  capNhat(s: TrangThaiKT) {
    const ctx = this.ctx, t = ctx.currentTime, k = 0.25
    const toc = Math.max(0, s.toc), on = doOn(s), quay = Math.min(1, toc / 12), r = toc / 100
    const fQ = F_QUAY * r, fC = SO_CANH * F_QUAY * r
    // tiếng ù (cánh, gầm, rền) nhỏ dần trên 90 MW, từ 130 MW tới 170 MW hầu như không nghe (người dùng chốt 31/12/2026)
    const em = s.mc901 && s.p > 90 ? Math.max(0.07, Math.min(1, 1 - 0.93 * (s.p - 90) / 40)) : 1
    // tuabin: cánh + gầm, nhịp vù vù rõ khi chưa hòa, êm và đều hơn khi đã hòa lưới
    this.oCanh.frequency.setTargetAtTime(Math.max(1, fC), t, k); this.oCanh2.frequency.setTargetAtTime(Math.max(3, 3 * fC), t, k)
    // tiếng cánh cao dần theo tốc độ; tiếng gầm (nước đẩy cánh) lớn theo độ ồn: lúc khởi động, tải thấp lớn hơn
    this.gCanh.gain.setTargetAtTime(0.45 * em * Math.min(1, toc / 30) * (0.5 + 0.5 * on), t, k)
    this.fGam.frequency.setTargetAtTime(320 + 220 * Math.min(1.5, r), t, k)
    this.gGam.gain.setTargetAtTime(1.6 * em * Math.min(1, toc / 4) * (0.15 + 0.85 * on), t, k)
    this.lfo.frequency.setTargetAtTime(Math.max(0.3, fQ), t, k)
    this.gLfo.gain.setTargetAtTime(quay * (s.mc901 ? 0.12 : 0.3), t, k)
    this.fNuoc.frequency.setTargetAtTime(380 + 350 * Math.min(1.5, r), t, k)
    this.gNuoc.gain.setTargetAtTime(0.3 * Math.min(1, toc / 4) * on * on, t, k)
    // vọt tốc 110 → 150 %: rít nhanh và rõ, cao độ lên theo tốc độ (người dùng chốt 31/12/2026)
    const vot = Math.max(0, Math.min(1, (toc - 103) / 10))
    const fR = 36 * fC // bậc 36 của tần số cánh, khớp vòng quay: 110 % (275 v/ph) ≈ 2,1 kHz, 150 % (375 v/ph) ≈ 2,9 kHz
    this.oRit.frequency.setTargetAtTime(fR / 2, t, 0.05); this.fRit.frequency.setTargetAtTime(fR, t, 0.05)
    this.gRit.gain.setTargetAtTime(1.1 * vot, t, 0.06)
    // phụ trợ chạy từ lúc có lệnh khởi động đến khi dừng hẳn
    const phu = s.lenh !== "dung" || toc > 0.5
    this.gPhu.gain.setTargetAtTime(phu ? 0.12 : 0, t, 0.6)
    // rền rotor / stator
    const coKT = s.excOn && s.u > 5
    this.gDien.gain.setTargetAtTime(coKT ? 0.04 * em * Math.min(1, s.u / 100) : 0, t, k)
    // xâm thực ở tải thấp và lúc khởi động: tiếng lách tách ngẫu nhiên, thưa dày theo độ ồn
    if (this.mayBat && quay > 0.3 && on > 0.6) {
      const nhip = 5 * (on - 0.6) / 0.4 // lần / s, chỉ lúc mới khởi động, thưa
      while (this.tLach < t) {
        this.tLach = Math.max(this.tLach, t) + (-Math.log(1 - Math.random()) / nhip)
        if (this.tLach < t + 0.2) this.lach(this.tLach, 0.05 + 0.08 * Math.random() * on)
      }
    } else this.tLach = t
  }

  private lach(t: number, a: number) {
    const ctx = this.ctx
    const x = ctx.createBufferSource(); x.buffer = this.nhieu; x.playbackRate.value = 0.6 + Math.random() * 0.8
    const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 500 + Math.random() * 700; f.Q.value = 1.5
    const g = ctx.createGain(); g.gain.setValueAtTime(a, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.03)
    x.connect(f); f.connect(g); g.connect(this.gMay); x.start(t, Math.random()); x.stop(t + 0.04)
  }

  /** tiếng "cạch" máy cắt; cắt mạnh hơn đóng */
  cach(manh: boolean) {
    const ctx = this.ctx, t = ctx.currentTime
    const n = ctx.createBufferSource(); n.buffer = this.nhieu
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 1200
    const g = ctx.createGain(); g.gain.setValueAtTime(manh ? 0.9 : 0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + (manh ? 0.09 : 0.06))
    n.connect(hp); hp.connect(g); g.connect(this.gTT); n.start(t); n.stop(t + 0.12)
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(manh ? 140 : 180, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.12)
    const go = ctx.createGain(); go.gain.setValueAtTime(manh ? 0.8 : 0.45, t); go.gain.exponentialRampToValueAtTime(0.001, t + 0.14)
    o.connect(go); go.connect(this.gTT); o.start(t); o.stop(t + 0.16)
  }

  /** tiếng "bụp" ngắn khi F02 dẫn */
  bup() {
    const ctx = this.ctx, t = ctx.currentTime
    const o = ctx.createOscillator(); o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.25)
    const go = ctx.createGain(); go.gain.setValueAtTime(1, t); go.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
    o.connect(go); go.connect(this.gTT); o.start(t); o.stop(t + 0.32)
    const n = ctx.createBufferSource(); n.buffer = this.nhieu
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 900
    const g = ctx.createGain(); g.gain.setValueAtTime(0.7, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18)
    n.connect(lp); lp.connect(g); g.connect(this.gTT); n.start(t); n.stop(t + 0.2)
  }

  /** còi báo động: tiếng "tít tít tít" nhanh và đều (người dùng chốt), 5 tiếng / s, kêu đến khi tắt */
  coi(bat: boolean) {
    if (bat === this.coiBat) return
    this.coiBat = bat
    const g = this.gCoi.gain
    if (bat) {
      let tb = this.ctx.currentTime + 0.02
      const len = () => { // xếp lịch trước 0,3 s theo đồng hồ âm thanh để nhịp đều
        const now = this.ctx.currentTime
        if (tb < now) tb = now + 0.02
        while (tb < now + 0.3) {
          g.setValueAtTime(0, tb); g.linearRampToValueAtTime(0.07, tb + 0.004)
          g.setValueAtTime(0.07, tb + 0.09); g.linearRampToValueAtTime(0, tb + 0.095)
          tb += 0.2
        }
      }
      len(); this.hen = window.setInterval(len, 100)
    } else {
      if (this.hen != null) window.clearInterval(this.hen)
      this.hen = null
      const t = this.ctx.currentTime
      g.cancelScheduledValues(t); g.setValueAtTime(0, t)
    }
  }

  dong() { this.coi(false); void this.ctx.close() }
}
