export class Vec2 {
	readonly value: [number, number]

	constructor(...value: [number, number]) {
		this.value = value
	}

	get length(): number {
		return Math.sqrt(this.x ** 2 + this.y ** 2)
	}

	add(vec: Vec2): Vec2 {
		return new Vec2(this.x + vec.x, this.y + vec.y)
	}

	scale(scale: number): Vec2 {
		return new Vec2(this.x * scale, this.y * scale)
	}

	invert(): Vec2 {
		return new Vec2(-this.x, -this.y)
	}

	normalize(): Vec2 {
		if (this.length === 0) return new Vec2(0, 0)
		return new Vec2(this.x / this.length, this.y / this.length)
	}

	lerp(vec: Vec2, t: number): Vec2 {
		return new Vec2(this.x * (1 - t) + vec.x * t, this.y * (1 - t) + vec.y * t)
	}

	dot(vec: Vec2): number {
		return this.x * vec.x + this.y * vec.y
	}

	rotate(vec: Vec2): Vec2 {
		const nvec = vec.normalize()
		return new Vec2(this.x * nvec.x - this.y * nvec.y, this.x * nvec.y + this.y * nvec.x)
	}

	act(...mat: [number, number, number, number]): Vec2 {
		return new Vec2(this.x * mat[0] + this.y * mat[1], this.x * mat[2] + this.y * mat[3])
	}

	get x(): number {
		return this.value[0]
	}
	get y(): number {
		return this.value[1]
	}
}
