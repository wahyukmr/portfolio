export function HeroVisualFallback() {
	return (
		<svg
			viewBox="0 0 520 470"
			className="hero-visual__fallback"
			fill="none"
			role="presentation"
		>
			<defs>
				<radialGradient id="nexus-core-glow">
					<stop offset="0%" stopColor="#ff66b6" stopOpacity="0.72" />
					<stop offset="100%" stopColor="#ff66b6" stopOpacity="0" />
				</radialGradient>
				<linearGradient id="nexus-armor" x1="150" y1="105" x2="355" y2="390">
					<stop offset="0%" stopColor="#a55c91" />
					<stop offset="48%" stopColor="#49344f" />
					<stop offset="100%" stopColor="#17131d" />
				</linearGradient>
				<linearGradient id="nexus-ring" x1="75" y1="75" x2="430" y2="385">
					<stop offset="0%" stopColor="#ff7fbe" />
					<stop offset="52%" stopColor="#d44c9b" />
					<stop offset="100%" stopColor="#8864b4" />
				</linearGradient>
				<filter
					id="nexus-soft-glow"
					x="-80%"
					y="-80%"
					width="260%"
					height="260%"
				>
					<feGaussianBlur stdDeviation="12" />
				</filter>
			</defs>

			{/* Blueprint field. */}
			<g
				className="hero-visual__blueprint-grid"
				stroke="#e9afd2"
				strokeOpacity="0.16"
			>
				{Array.from({ length: 15 }, (_, index) => {
					const position = index * 38 + 8;
					return (
						<g key={position}>
							<path d={`M${position} 0 V470`} />
							<path d={`M0 ${position} H520`} />
						</g>
					);
				})}
			</g>

			<ellipse
				cx="262"
				cy="233"
				rx="160"
				ry="156"
				fill="url(#nexus-core-glow)"
				opacity="0.65"
				filter="url(#nexus-soft-glow)"
			/>

			{/* Connected Core framework. */}
			<g className="hero-visual__ambient-ring">
				<ellipse
					cx="260"
					cy="235"
					rx="202"
					ry="103"
					stroke="url(#nexus-ring)"
					strokeWidth="2"
					transform="rotate(-27 260 235)"
				/>
				<ellipse
					cx="260"
					cy="235"
					rx="176"
					ry="135"
					stroke="#b77cc0"
					strokeOpacity="0.7"
					strokeWidth="1.5"
					transform="rotate(39 260 235)"
				/>
				<ellipse
					cx="260"
					cy="235"
					rx="145"
					ry="183"
					stroke="#f0a4d0"
					strokeOpacity="0.48"
					strokeWidth="1.2"
					transform="rotate(-59 260 235)"
				/>
			</g>

			<g stroke="#e68cbe" strokeWidth="1.3" strokeOpacity="0.64">
				<path d="M76 145 L154 178 L190 195" />
				<path d="M442 140 L365 175 L330 194" />
				<path d="M82 331 L167 299 L192 278" />
				<path d="M436 331 L350 299 L328 278" />
			</g>

			{/* Secondary technology nodes. */}
			<g className="hero-visual__ambient-nodes">
				<g transform="translate(74 140) rotate(45)">
					<rect
						x="-13"
						y="-13"
						width="26"
						height="26"
						rx="3"
						stroke="#f174b6"
						strokeWidth="2"
					/>
					<path d="M-7 0 H7 M0 -7 V7" stroke="#f174b6" />
				</g>
				<g transform="translate(444 139)">
					<path
						d="M0 -17 L15 0 L0 17 L-15 0 Z"
						stroke="#d992c4"
						strokeWidth="2"
					/>
					<circle r="4" fill="#ff6fb9" />
				</g>
				<g transform="translate(76 333)">
					<circle r="15" stroke="#c18ac5" strokeWidth="2" />
					<circle r="5" fill="#ed68aa" />
				</g>
				<g transform="translate(442 331) rotate(45)">
					<rect
						x="-12"
						y="-12"
						width="24"
						height="24"
						rx="3"
						stroke="#e6a2cd"
						strokeWidth="2"
					/>
				</g>
			</g>

			{/* Synthetic operator — faceless helmet and upper body silhouette. */}
			<g className="hero-visual__operator">
				<path
					d="M184 287 L162 306 L143 365 L162 387 L204 352 L220 320 Z"
					fill="url(#nexus-armor)"
					stroke="#b87aa8"
					strokeWidth="2"
				/>
				<path
					d="M337 287 L357 306 L377 365 L358 387 L316 352 L300 320 Z"
					fill="url(#nexus-armor)"
					stroke="#b87aa8"
					strokeWidth="2"
				/>
				<path
					d="M192 264 L328 264 L358 338 L329 411 L191 411 L162 338 Z"
					fill="url(#nexus-armor)"
					stroke="#c47da9"
					strokeWidth="2"
				/>
				<path
					d="M212 275 L260 300 L307 275 L323 341 L260 379 L197 341 Z"
					fill="#332438"
					stroke="#ed6daf"
					strokeWidth="1.5"
				/>
				<path
					d="M260 301 L284 333 L260 365 L236 333 Z"
					fill="#d84c99"
					opacity="0.78"
				/>
				<path
					d="M260 311 L272 333 L260 351 L248 333 Z"
					fill="#ff9acb"
					opacity="0.9"
				/>

				{/* Neck. */}
				<path
					d="M234 240 L286 240 L294 275 L260 293 L226 275 Z"
					fill="#51364e"
					stroke="#bf78a5"
					strokeWidth="1.5"
				/>

				{/* Helmet silhouette. */}
				<path
					d="M194 157 Q199 91 260 86 Q321 91 326 157 L311 219 Q300 248 260 252 Q220 248 209 219 Z"
					fill="url(#nexus-armor)"
					stroke="#d68ab8"
					strokeWidth="2"
				/>
				<path
					d="M204 169 Q260 143 316 169 L307 207 Q260 231 213 207 Z"
					fill="#15111c"
					stroke="#ec63ad"
					strokeWidth="2"
				/>
				<path
					d="M224 183 Q260 174 296 183"
					stroke="#ff83bf"
					strokeWidth="3"
					strokeLinecap="round"
				/>
				<path
					d="M230 112 L245 99 L275 99 L291 112"
					stroke="#f1a0cd"
					strokeWidth="2"
				/>
				<path d="M260 87 V111" stroke="#e95ba7" strokeWidth="3" />

				{/* Helmet side modules. */}
				<g fill="#765071" stroke="#e7a1cc" strokeWidth="1.5">
					<rect x="184" y="169" width="21" height="42" rx="6" />
					<rect x="315" y="169" width="21" height="42" rx="6" />
				</g>
				<g fill="#f36caf">
					<circle cx="194" cy="189" r="4" />
					<circle cx="326" cy="189" r="4" />
				</g>

				{/* Shoulder armor and chest signal. */}
				<path
					d="M173 281 L194 255 L220 268 L208 310 L177 318 L159 300 Z"
					fill="#684462"
					stroke="#e88dc1"
					strokeWidth="1.5"
				/>
				<path
					d="M347 281 L326 255 L300 268 L312 310 L343 318 L361 300 Z"
					fill="#684462"
					stroke="#e88dc1"
					strokeWidth="1.5"
				/>
				<circle cx="260" cy="330" r="21" stroke="#f27ab8" strokeWidth="2" />
				<circle cx="260" cy="330" r="11" fill="#f34c9d" />
				<circle cx="260" cy="330" r="4" fill="#ffd3eb" />
			</g>

			{/* Compact tech artifacts mirror the optional 3D scene without loading WebGL. */}
			<g stroke="#eaa1cd" strokeWidth="1.4" fill="#211723">
				<g transform="translate(27 204)">
					<rect width="66" height="42" rx="5" fill="#302438" stroke="#a86a9b" />
					<rect
						x="7"
						y="7"
						width="52"
						height="28"
						rx="2"
						fill="#1c1522"
						stroke="#75466f"
					/>
					<path
						d="M13 15 H43 M13 21 H35 M13 27 H49"
						stroke="#d95c9f"
						strokeWidth="2"
					/>
					<circle cx="52" cy="13" r="2.2" fill="#ff8bc5" stroke="none" />
				</g>
				<g transform="translate(431 219)">
					<path d="M0 15 L18 0 L36 15 L18 30 Z" fill="#39263e" />
					<path
						d="M18 6 L28 15 L18 24 L8 15 Z"
						fill="#e653a0"
						stroke="#ffb8dc"
					/>
					<circle cx="18" cy="15" r="3" fill="#fff0f8" stroke="none" />
				</g>
				<g transform="translate(421 323)">
					<rect width="69" height="31" rx="4" fill="#302438" stroke="#a86a9b" />
					<path d="M10 10 H43 M10 17 H33" stroke="#d95c9f" strokeWidth="2" />
					<circle cx="55" cy="15" r="4" fill="#f06aa9" stroke="none" />
				</g>
			</g>

			{/* Data markers and small technical details. */}
			<g
				fontFamily="monospace"
				fontSize="9"
				letterSpacing="1.5"
				fill="#e9abd0"
				opacity="0.8"
			>
				<text x="30" y="116">
					NODE / 01
				</text>
				<text x="391" y="111">
					SIGNAL / 02
				</text>
				<text x="26" y="374">
					NEXUS CORE
				</text>
				<text x="390" y="374">
					ACTIVE FIELD
				</text>
			</g>
			<g fill="#f078b7">
				<circle cx="153" cy="178" r="3" />
				<circle cx="366" cy="175" r="3" />
				<circle cx="167" cy="299" r="3" />
				<circle cx="350" cy="299" r="3" />
			</g>
		</svg>
	);
}
