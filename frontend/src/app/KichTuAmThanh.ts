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
 *  khởi động lớn, gần 100 % tốc độ êm dần; phát 0–90 MW lớn, 100–170 MW êm dần; dừng máy nhỏ dần */
export function doOn(s: Pick<TrangThaiKT, "toc" | "mc901" | "p" | "lenh">) {
  if (s.toc < 0.5) return 0
  if (s.mc901) return s.p <= 90 ? 1 : s.p < 100 ? 1 - 0.15 * (s.p - 90) / 10 : Math.max(0.3, 0.85 - 0.5 * (s.p - 100) / 70)
  if (s.toc > 100.5) return 0.8 // tốc độ vọt sau khi cắt 901
  if (s.lenh === "dung") return 0.25 * Math.min(1, s.toc / 100)
  return s.toc < 99.5 ? 1 - 0.65 * s.toc / 100 : 0.35
}

export class AmThanh {
  private ctx: AudioContext
  private master: GainNode; private gMay: GainNode; private gTT: GainNode
  private osc1: OscillatorNode; private osc2: OscillatorNode; private gHum: GainNode
  private gNuoc: GainNode; private fNuoc: BiquadFilterNode; private gRung: GainNode
  private gDien: GainNode
  private oCoi: OscillatorNode; private gCoi: GainNode; private coiBat = false; private hen: number | null = null
  private nhieu: AudioBuffer

  constructor() {
    const ctx = new AudioContext(); this.ctx = ctx
    this.master = ctx.createGain(); this.master.connect(ctx.destination)
    this.gMay = ctx.createGain(); this.gMay.connect(this.master)
    this.gTT = ctx.createGain(); this.gTT.connect(this.master)
    // nhiễu trắng 2 s dùng chung
    this.nhieu = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const d = this.nhieu.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    // tiếng ù tuabin: răng cưa + tam giác bậc 3, lọc thấp
    const loc = ctx.createBiquadFilter(); loc.type = "lowpass"; loc.frequency.value = 500
    this.gHum = ctx.createGain(); this.gHum.gain.value = 0; loc.connect(this.gHum); this.gHum.connect(this.gMay)
    this.osc1 = ctx.createOscillator(); this.osc1.type = "sawtooth"; this.osc1.frequency.value = 1
    this.osc2 = ctx.createOscillator(); this.osc2.type = "triangle"; this.osc2.frequency.value = 3
    const g2 = ctx.createGain(); g2.gain.value = 0.5
    this.osc1.connect(loc); this.osc2.connect(g2); g2.connect(loc); this.osc1.start(); this.osc2.start()
    // tiếng nước: nhiễu lọc dải
    const n1 = ctx.createBufferSource(); n1.buffer = this.nhieu; n1.loop = true
    this.fNuoc = ctx.createBiquadFilter(); this.fNuoc.type = "bandpass"; this.fNuoc.frequency.value = 600; this.fNuoc.Q.value = 0.6
    this.gNuoc = ctx.createGain(); this.gNuoc.gain.value = 0
    n1.connect(this.fNuoc); this.fNuoc.connect(this.gNuoc); this.gNuoc.connect(this.gMay); n1.start()
    // tiếng rung trầm (nước xoáy vùng tải thấp, khởi động)
    const n2 = ctx.createBufferSource(); n2.buffer = this.nhieu; n2.loop = true; n2.playbackRate.value = 0.7
    const fR = ctx.createBiquadFilter(); fR.type = "lowpass"; fR.frequency.value = 140
    this.gRung = ctx.createGain(); this.gRung.gain.value = 0
    n2.connect(fR); fR.connect(this.gRung); this.gRung.connect(this.gMay); n2.start()
    // rung điện từ 100 Hz (có kích từ), nhẹ
    this.gDien = ctx.createGain(); this.gDien.gain.value = 0; this.gDien.connect(this.gMay)
    for (const [f, a] of [[100, 1], [200, 0.35]] as const) {
      const o = ctx.createOscillator(); o.frequency.value = f; const g = ctx.createGain(); g.gain.value = a
      o.connect(g); g.connect(this.gDien); o.start()
    }
    // còi báo động
    this.oCoi = ctx.createOscillator(); this.oCoi.type = "square"; this.oCoi.frequency.value = 880
    this.gCoi = ctx.createGain(); this.gCoi.gain.value = 0
    this.oCoi.connect(this.gCoi); this.gCoi.connect(this.gTT); this.oCoi.start()
  }

  /** gọi sau một thao tác của người dùng để trình duyệt cho phát tiếng */
  moKhoa() { if (this.ctx.state === "suspended") void this.ctx.resume() }

  datCai(c: CaiAm, dung: boolean) {
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(c.vol * 0.7, t, 0.05)
    this.gMay.gain.setTargetAtTime(c.may ? 1 : 0, t, 0.05)
    this.gTT.gain.setTargetAtTime(c.thaoTac ? 1 : 0, t, 0.05)
    if (dung || (!c.may && !c.thaoTac)) { if (this.ctx.state === "running") void this.ctx.suspend() }
    else this.moKhoa()
  }

  /** tiếng máy theo trạng thái tổ máy */
  capNhat(s: TrangThaiKT) {
    const t = this.ctx.currentTime, k = 0.25
    const toc = Math.max(0, s.toc), on = doOn(s), quay = Math.min(1, toc / 15)
    const f = 6 + 64 * toc / 100 // Hz, ù theo tốc độ quay
    this.osc1.frequency.setTargetAtTime(f, t, k); this.osc2.frequency.setTargetAtTime(3 * f, t, k)
    this.gHum.gain.setTargetAtTime(0.22 * quay * (0.55 + 0.45 * on), t, k)
    this.fNuoc.frequency.setTargetAtTime(350 + 450 * Math.min(1.5, toc / 100), t, k)
    this.gNuoc.gain.setTargetAtTime(0.55 * quay * on, t, k)
    this.gRung.gain.setTargetAtTime(0.9 * quay * on * on, t, k)
    const coKT = s.excOn && s.u > 5
    this.gDien.gain.setTargetAtTime(coKT ? 0.035 * (0.5 + 0.5 * Math.min(1, s.p / 170)) : 0, t, k)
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

  /** còi báo động: hai âm luân phiên, kêu đến khi tắt */
  coi(bat: boolean) {
    if (bat === this.coiBat) return
    this.coiBat = bat
    const t = this.ctx.currentTime
    if (bat) {
      let cao = true
      const nhip = () => { this.oCoi.frequency.setValueAtTime(cao ? 880 : 660, this.ctx.currentTime); cao = !cao }
      nhip(); this.hen = window.setInterval(nhip, 380)
      this.gCoi.gain.setTargetAtTime(0.12, t, 0.02)
    } else {
      if (this.hen != null) window.clearInterval(this.hen)
      this.hen = null
      this.gCoi.gain.setTargetAtTime(0, t, 0.02)
    }
  }

  dong() { this.coi(false); void this.ctx.close() }
}
