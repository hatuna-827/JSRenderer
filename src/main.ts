/* - import ------------------------------------------------------------------------------------ */
import './style.css'
import { Vec2 } from './vector'
/* - const ------------------------------------------------------------------------------------- */
const draw_size = 1000

const settings = {
	camera: { p: new Vec2(-50, 0), n: new Vec2(1, 0), angle: 0.5, near: 1, far: 100 },
	light: { p: new Vec2(-25, 25), n: new Vec2(1, 0) },
}

const camera = {
	...settings.camera,
	n: settings.camera.n.normalize(),
	window_width: 2 * Math.tan((settings.camera.angle * Math.PI) / 2),
}
const light = { ...settings.light, n: settings.light.n.normalize() }
const points = [
	[
		{ p: new Vec2(50, 0), n: new Vec2(-1, 0) },
		{ p: new Vec2(50, 50), n: new Vec2(-1, 0) },
		{ p: new Vec2(50, 50), n: new Vec2(0, -1) },
		{ p: new Vec2(0, 50), n: new Vec2(0, -1) },
	],
	[
		{ p: new Vec2(50, 0), n: new Vec2(-1, 0) },
		{ p: new Vec2(0, -50), n: new Vec2(0, 1) },
	],
]
const keys = new Set()
/* - init -------------------------------------------------------------------------------------- */
document.querySelector<HTMLDivElement>('#main')!.innerHTML =
	`<canvas id="canvas" height="${draw_size}" width="${draw_size}"></canvas>`

const canvas = document.querySelector<HTMLCanvasElement>('#canvas')
const ctx = canvas ? canvas.getContext('2d') : null

draw()

const intervalms = 10
const movementSpeed = intervalms / 50 // 20 / s
const rotationSpeed = (intervalms * Math.PI) / 2000 // pi/2 / s
setInterval(() => {
	let d: [number, number] = [0, 0] // [前,左]
	let turn = 0 // 右- 左+
	const nv = camera.n.normalize()

	if (keys.has('w')) {
		d[0] += 1
	}
	if (keys.has('a')) {
		d[1] += 1
	}
	if (keys.has('s')) {
		d[0] -= 1
	}
	if (keys.has('d')) {
		d[1] -= 1
	}
	if (keys.has('ArrowLeft')) {
		turn += 1
	}
	if (keys.has('ArrowRight')) {
		turn -= 1
	}

	if (d[0] !== 0 || d[1] !== 0) {
		camera.p = camera.p.add(new Vec2(...d).rotate(nv).normalize().scale(movementSpeed))
	}

	if (turn !== 0) {
		camera.n = camera.n.rotate(
			new Vec2(Math.cos(rotationSpeed * turn), Math.sin(rotationSpeed * turn)).normalize()
		)
	}

	if (d[0] !== 0 || d[1] !== 0 || turn !== 0) {
		draw()
	}
}, intervalms)

/* - add eventListener ------------------------------------------------------------------------- */
window.addEventListener('keydown', function (e) {
	keys.add(e.key)
})
window.addEventListener('keyup', function (e) {
	keys.delete(e.key)
})
/* - function ---------------------------------------------------------------------------------- */
function render2D() {
	if (!ctx) return
	const offset = new Vec2(200, 200)
	const scale = 2
	ctx.beginPath()
	Array.from([camera, light]).forEach(({ p, n }, i) => {
		const position = p.scale(scale).act(1, 0, 0, -1).add(offset)
		ctx.moveTo(...position.value)
		const nvdir = n
			.normalize()
			.scale(scale * 10)
			.act(1, 0, 0, -1)
		ctx.lineTo(...position.add(nvdir).value)
		if (i === 0) {
		}
	})
	ctx.strokeStyle = '#00f'
	ctx.stroke()
	points.forEach(line => {
		line.forEach((point, i) => {
			const position = offset.add(point.p.scale(scale).act(1, 0, 0, -1))
			if (i !== 0) {
				ctx.beginPath()
				ctx.moveTo(...offset.add(line[i - 1].p.scale(scale).act(1, 0, 0, -1)).value)
				ctx.lineTo(...position.value)
				ctx.strokeStyle = '#000'
				ctx.stroke()
			}
			ctx.beginPath()
			ctx.moveTo(...position.value)
			ctx.lineTo(...position.add(point.n.scale(scale * 10).act(1, 0, 0, -1)).value)
			ctx.strokeStyle = '#00f'
			ctx.stroke()
		})
	})
}

function renderCamera() {
	if (!ctx) return
	const Cpoints = points.map(line => line.map(point => transformToCamera([point.p, point.n])))
	const Buffer: ({ brightness: number; depth: number; distance: number } | null)[] = Array.from(
		{ length: 500 },
		() => null
	)
	const Cligth = transformToCamera([light.p, light.n])[1].invert()

	Cpoints.forEach(line => {
		for (let i = 0; i < line.length - 1; ++i) {
			const startP = line[i][0]
			const endP = line[i + 1][0]
			const startNv = line[i][1]
			const endNv = line[i + 1][1]
			const startX = clamp(line[i][0].x * 5, -249, 249)
			const endX = clamp(line[i + 1][0].x * 5, -249, 249)
			const step = startX <= endX ? 1 : -1
			for (let j = Math.round(startX); j * step <= endX * step; j += step) {
				const t = (j - startX) / (endX - startX)
				const p = startP.lerp(endP, t)
				const depth = line[i][0].y * (1 - t) + line[i + 1][0].y * t
				const buf = Buffer[j + 250]
				if (depth < 0 || (buf !== null && buf.depth <= depth)) {
					continue
				}
				let normal_v = startNv.lerp(endNv, t).normalize()
				if (normal_v.y > 0) {
					normal_v = normal_v.invert()
				}
				Buffer[j + 250] = {
					brightness: normal_v.dot(Cligth),
					depth,
					distance: Math.sqrt(p.x ** 2 + p.y ** 2),
				}
			}
		}
	})

	for (let i = 0; i < 500; ++i) {
		const buf = Buffer[i]
		if (buf !== null) {
			const hex = clamp(Math.round(buf.brightness * 100 + 100), 0, 255)
				.toString(16)
				.padStart(2, '0')
			ctx.fillStyle = `#${hex}${hex}${hex}`
			const height = clamp(10000 / buf.distance, 10, 500)
			ctx.fillRect(2 * i, 500 - height / 2, 2, height)
		}
	}
}

function transformToCamera([p, n]: [Vec2, Vec2]): [Vec2, Vec2] {
	const P = p.add(camera.p.invert())
	const F = camera.n.act(0, 1, 1, 0)
	return [P.rotate(F), n.rotate(F).normalize()]
}

function clamp(x: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, x))
}

function draw() {
	if (!ctx) return
	ctx.fillStyle = '#fff'
	ctx.fillRect(0, 0, draw_size, draw_size)
	ctx.strokeStyle = '#000'
	ctx.lineWidth = 2
	render2D()
	renderCamera()
}
/* --------------------------------------------------------------------------------------------- */
