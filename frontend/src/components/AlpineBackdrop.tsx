export function AlpineBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-0 overflow-hidden select-none"
    >
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="xMidYMax slice"
        className="block h-[220px] w-full sm:h-[270px] lg:h-[310px]"
      >
        <defs>
          <linearGradient id="ridge-far" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#264657" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#142936" stopOpacity="0.58" />
          </linearGradient>
          <linearGradient id="ridge-mid" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#1A3544" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#0F202B" stopOpacity="0.86" />
          </linearGradient>
          <linearGradient id="snow-cap" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#DCEBF2" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#DCEBF2" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Distant alpine mountain ridge */}
        <path
          d="M0 245 L145 148 L248 205 L402 92 L548 188 L692 126 L838 206 L992 104 L1142 186 L1278 134 L1440 220 L1440 340 L0 340 Z"
          fill="url(#ridge-far)"
        />
        {/* Subtle snow caps on distant peaks */}
        <path
          d="M402 92 L456 127 L424 124 L406 142 L386 122 L352 129 Z"
          fill="url(#snow-cap)"
        />
        <path
          d="M992 104 L1042 132 L1012 131 L994 148 L975 129 L946 135 Z"
          fill="url(#snow-cap)"
        />
        <path
          d="M145 148 L186 171 L162 170 L146 182 L131 168 L108 173 Z"
          fill="url(#snow-cap)"
        />

        {/* Midground foothills */}
        <path
          d="M0 272 Q190 218 390 258 T820 242 T1240 255 T1440 236 L1440 340 L0 340 Z"
          fill="url(#ridge-mid)"
        />

        {/* Pine tree silhouette band */}
        <g fill="#0D1D26" fillOpacity="0.88">
          <path d="M26 340 L48 250 L36 250 L54 206 L44 206 L60 172 L76 206 L66 206 L84 250 L72 250 L94 340 Z" />
          <path d="M84 340 L102 268 L92 268 L108 232 L100 232 L113 204 L126 232 L118 232 L134 268 L124 268 L142 340 Z" />
          <path d="M138 340 L152 284 L145 284 L158 252 L171 284 L164 284 L178 340 Z" />
          <path d="M214 340 L232 266 L222 266 L238 228 L230 228 L244 198 L258 228 L250 228 L266 266 L256 266 L274 340 Z" />
          <path d="M292 340 L306 286 L298 286 L312 254 L326 286 L318 286 L332 340 Z" />
          <path d="M1110 340 L1124 282 L1116 282 L1130 248 L1144 282 L1136 282 L1150 340 Z" />
          <path d="M1174 340 L1194 258 L1182 258 L1200 218 L1190 218 L1206 184 L1222 218 L1212 218 L1230 258 L1218 258 L1238 340 Z" />
          <path d="M1248 340 L1264 276 L1254 276 L1270 240 L1286 276 L1276 276 L1292 340 Z" />
          <path d="M1316 340 L1338 252 L1325 252 L1344 206 L1332 206 L1350 166 L1368 206 L1356 206 L1375 252 L1362 252 L1384 340 Z" />
          <path d="M1382 340 L1398 274 L1390 274 L1405 240 L1420 274 L1412 274 L1428 340 Z" />
        </g>

        {/* Ground snow contour */}
        <path
          d="M0 318 Q240 296 520 316 T1040 308 T1440 316 L1440 340 L0 340 Z"
          fill="#0B161D"
        />
        <path
          d="M0 318 Q240 296 520 316 T1040 308 T1440 316"
          fill="none"
          stroke="#DCEBF2"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />
      </svg>
    </div>
  );
}
