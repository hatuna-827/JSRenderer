'use strict'
/* - import ------------------------------------------------------------------------------------ */
import './style.css'
/* - const ------------------------------------------------------------------------------------- */
const draw_size = 1000

const settings = {
	camera: { x: -50, y: 0, nvx: 1, nvy: 0, angle: 0.5, near: 1, far: 100 },
}

const camera = {
	...settings.camera,
	window_width: 2 * Math.tan((settings.camera.angle * Math.PI) / 2),
}
const light = { x: -25, y: 25, nvx: 1, nvy: 0 }
const points = [
	[
		{ x: 50, y: 0, nvx: -1, nvy: 0 },
		{ x: 50, y: 50, nvx: -1, nvy: 0 },
		{ x: 50, y: 50, nvx: 0, nvy: -1 },
		{ x: 0, y: 50, nvx: 0, nvy: -1 },
	],
	[
		{ x: 50, y: 0, nvx: -1, nvy: 0 },
		{ x: 0, y: -50, nvx: 0, nvy: 1 },
	],
]
const keys = new Set()
/* - init -------------------------------------------------------------------------------------- */
document.querySelector<HTMLDivElement>('#main')!.innerHTML =
	`<canvas id="canvas" height="${draw_size}" width="${draw_size}"></canvas>`

const canvas = document.querySelector<HTMLCanvasElement>('#canvas')
const ctx = canvas ? canvas.getContext('2d') : null

draw()

setInterval(() => {
	let d: [number, number] = [0, 0] // [右,前]
	let turn = 0 // 右+ 左-
	const ratio = 0.3
	const nv = normalize([camera.nvx, camera.nvy])

	if (keys.has('w')) {
		d[1] += 1
	}
	if (keys.has('a')) {
		d[0] -= 1
	}
	if (keys.has('s')) {
		d[1] -= 1
	}
	if (keys.has('d')) {
		d[0] += 1
	}
	if (keys.has('ArrowLeft')) {
		turn -= 1
	}
	if (keys.has('ArrowRight')) {
		turn += 1
	}

	if (d[0] !== 0 || d[1] !== 0) {
		d = normalize(d)
		camera.x += (d[0] * nv[1] + d[1] * nv[0]) * ratio
		camera.y += (-d[0] * nv[0] + d[1] * nv[1]) * ratio
	}

	if (turn !== 0) {
		const rotate = normalize([1, -turn * ratio * 0.05])
		camera.nvx = camera.nvx * rotate[0] - camera.nvy * rotate[1]
		camera.nvy = camera.nvx * rotate[1] + camera.nvy * rotate[0]
	}

	if (d[0] !== 0 || d[1] !== 0 || turn !== 0) {
		draw()
	}
}, 10)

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
	const offset = { x: 200, y: 200 }
	const scale = 2
	ctx.beginPath()
	Array.from([camera, light]).forEach(({ x, y, nvx, nvy }, i) => {
		ctx.moveTo(offset.x + x * scale, offset.y - y * scale)
		const nvdir = normalize([nvx, nvy])
		ctx.lineTo(
			offset.x + x * scale + nvdir[0] * scale * 10,
			offset.y - y * scale - nvdir[1] * scale * 10
		)
		if (i === 0) {
		}
	})
	ctx.strokeStyle = '#00f'
	ctx.stroke()
	points.forEach(line => {
		line.forEach((point, i) => {
			if (i !== 0) {
				ctx.beginPath()
				ctx.moveTo(offset.x + line[i - 1].x * scale, offset.y - line[i - 1].y * scale)
				ctx.lineTo(offset.x + point.x * scale, offset.y - point.y * scale)
				ctx.strokeStyle = '#000'
				ctx.stroke()
			}
			ctx.beginPath()
			ctx.moveTo(
				offset.x + point.x * scale + point.nvx * scale * 10,
				offset.y - point.y * scale - point.nvy * scale * 10
			)
			ctx.lineTo(offset.x + point.x * scale, offset.y - point.y * scale)
			ctx.strokeStyle = '#00f'
			ctx.stroke()
		})
	})
}

function renderCamera() {
	if (!ctx) return
	const Cpoints = points.map(line =>
		line.map(point => transformToCamera([point.x, point.y, point.nvx, point.nvy]))
	)
	const Buffer: ({ brightness: number; depth: number; distance: number } | null)[] = Array.from(
		{ length: 500 },
		() => null
	)
	const Cligth = opp(
		transformToCamera([light.x, light.y, light.nvx, light.nvy]).slice(2, 4) as [number, number]
	)

	Cpoints.forEach(line => {
		for (let i = 0; i < line.length - 1; ++i) {
			const startNv = normalize([line[i][2], line[i][3]])
			const endNv = normalize([line[i + 1][2], line[i + 1][3]])
			const startX = clamp(line[i][0] * 5, -249, 249)
			const endX = clamp(line[i + 1][0] * 5, -249, 249)
			const step = startX <= endX ? 1 : -1
			for (let j = Math.round(startX); j * step <= endX * step; j += step) {
				const t = (j - startX) / (endX - startX)
				const depth = line[i][1] * (1 - t) + line[i + 1][1] * t
				const buf = Buffer[j + 250]
				if (depth < 0 || (buf !== null && buf.depth <= depth)) {
					continue
				}
				let normal_v = normalize([
					startNv[0] * (1 - t) + endNv[0] * t,
					startNv[1] * (1 - t) + endNv[1] * t,
				])
				if (normal_v[1] > 0) {
					normal_v = opp(normal_v)
				}
				Buffer[j + 250] = {
					brightness: dot(normal_v, Cligth),
					depth,
					distance: Math.sqrt(
						(line[i][0] * (1 - t) + line[i + 1][0] * t) ** 2 +
							(line[i][1] * (1 - t) + line[i + 1][1] * t) ** 2
					),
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

function transformToCamera([a, b, c, d]: [number, number, number, number]): [
	number,
	number,
	number,
	number,
] {
	const P: [number, number] = [a - camera.x, b - camera.y]
	const F = normalize([camera.nvx, camera.nvy])
	const R: [number, number] = [F[1], -F[0]]
	const Q: [number, number] = [dot(P, R), dot(P, F)]
	const D: [number, number] = [c, d]
	return [...Q, dot(D, R), dot(D, F)]
}

function normalize([a, b]: [number, number]): [number, number] {
	const magnitude = Math.sqrt(a ** 2 + b ** 2)
	if (magnitude === 0) return [0, 0]
	return [a / magnitude, b / magnitude]
}
function dot([a, b]: [number, number], [c, d]: [number, number]): number {
	return a * c + b * d
}
function clamp(x: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, x))
}
function opp([a, b]: [number, number]): [number, number] {
	return [-a, -b]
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
