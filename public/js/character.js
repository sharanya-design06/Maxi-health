export class Companion {
  constructor(el,{speech=true}={}){this.el=el;this.speech=speech;this.action='idle';this.render();}
  render(){
    this.el.innerHTML=`<div class="companion action-${this.action}" aria-label="Maxi companion">
      <svg viewBox="0 0 240 300" role="img" aria-labelledby="companion-title companion-desc">
        <title id="companion-title">Maxi companion</title>
        <desc id="companion-desc">A soft white rounded companion with a friendly face</desc>
        <defs>
          <radialGradient id="bodyFill" cx="34%" cy="23%" r="78%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="56%" stop-color="#fdfdfb"/>
            <stop offset="82%" stop-color="#ececeb"/>
            <stop offset="100%" stop-color="#d7d9da"/>
          </radialGradient>
          <radialGradient id="headFill" cx="35%" cy="24%" r="72%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="72%" stop-color="#f7f7f5"/>
            <stop offset="100%" stop-color="#dcddde"/>
          </radialGradient>
          <radialGradient id="limbFill" cx="27%" cy="18%" r="82%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="68%" stop-color="#f3f3f1"/>
            <stop offset="100%" stop-color="#d1d3d4"/>
          </radialGradient>
          <linearGradient id="faceShade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity=".9"/>
            <stop offset="100%" stop-color="#e2e3e3" stop-opacity=".25"/>
          </linearGradient>
          <filter id="groundBlur" x="-30%" y="-200%" width="160%" height="500%">
            <feGaussianBlur stdDeviation="5"/>
          </filter>
          <filter id="softShadow" x="-30%" y="-30%" width="160%" height="170%">
            <feDropShadow dx="0" dy="7" stdDeviation="5" flood-color="#314648" flood-opacity=".22"/>
          </filter>
        </defs>

        <ellipse cx="120" cy="282" rx="72" ry="10" fill="#314648" opacity=".18" filter="url(#groundBlur)"/>

        <g class="mascot" filter="url(#softShadow)">
          <!-- left arm -->
          <g class="left-arm">
            <path d="M54 116 C31 139 23 176 31 205 C37 225 55 222 63 204 C72 183 79 145 75 124 C72 106 62 104 54 116Z" fill="url(#limbFill)" stroke="#dde0e0" stroke-width="1"/>
            <path d="M32 198 C27 214 34 228 45 225 C48 219 46 213 42 208" fill="none" stroke="#d0d2d3" stroke-width="7" stroke-linecap="round"/>
            <ellipse cx="43" cy="212" rx="5" ry="12" fill="#f8f8f6" transform="rotate(-24 43 212)"/>
          </g>
          <!-- right arm -->
          <g class="right-arm">
            <path d="M186 116 C209 139 217 176 209 205 C203 225 185 222 177 204 C168 183 161 145 165 124 C168 106 178 104 186 116Z" fill="url(#limbFill)" stroke="#dde0e0" stroke-width="1"/>
            <path d="M208 198 C213 214 206 228 195 225 C192 219 194 213 198 208" fill="none" stroke="#d0d2d3" stroke-width="7" stroke-linecap="round"/>
            <ellipse cx="197" cy="212" rx="5" ry="12" fill="#f8f8f6" transform="rotate(24 197 212)"/>
          </g>

          <!-- feet -->
          <g class="feet">
            <path d="M85 218 C77 237 77 263 86 276 C95 288 114 282 119 269 L120 224Z" fill="url(#limbFill)" stroke="#dfe0df" stroke-width="1"/>
            <path d="M155 218 C163 237 163 263 154 276 C145 288 126 282 121 269 L120 224Z" fill="url(#limbFill)" stroke="#dfe0df" stroke-width="1"/>
            <path d="M118 225 L122 225 L122 261" stroke="#d2d4d4" stroke-width="1" opacity=".65"/>
          </g>

          <!-- body -->
          <path d="M120 91 C77 91 47 124 43 169 C39 215 68 252 120 252 C172 252 201 215 197 169 C193 124 163 91 120 91Z" fill="url(#bodyFill)" stroke="#dfe0df" stroke-width="1.2"/>
          <ellipse cx="91" cy="126" rx="26" ry="62" fill="#ffffff" opacity=".20" transform="rotate(18 91 126)"/>
          <ellipse cx="161" cy="139" rx="18" ry="58" fill="#bfc3c4" opacity=".10" transform="rotate(-20 161 139)"/>

          <!-- head -->
          <g class="head">
            <ellipse cx="120" cy="66" rx="49" ry="43" fill="url(#headFill)" stroke="#dde0e0" stroke-width="1"/>
            <ellipse cx="102" cy="49" rx="16" ry="9" fill="#ffffff" opacity=".55" transform="rotate(-18 102 49)"/>
            <ellipse cx="108" cy="69" rx="4" ry="5" fill="#263536"/>
            <ellipse cx="132" cy="69" rx="4" ry="5" fill="#263536"/>
            <circle cx="107" cy="68" r="1.3" fill="#fff"/>
            <circle cx="131" cy="68" r="1.3" fill="#fff"/>
            <path d="M109 82 Q120 89 131 82" fill="none" stroke="#263536" stroke-width="3.2" stroke-linecap="round"/>
            <ellipse cx="120" cy="98" rx="13" ry="5" fill="url(#faceShade)" opacity=".45"/>
            <circle cx="76" cy="111" r="7" fill="#9ebfc1" opacity=".18"/>
            <circle cx="165" cy="111" r="7" fill="#9ebfc1" opacity=".18"/>
          </g>
        </g>
      </svg>
    </div>`;
  }
  setAction(action){
    this.action=action||'idle';this.render();
    if(this.speech&&window.speechSynthesis){
      const lines={idle:'',wave:"Hi, I'm here for you.",listen:'I’m listening.',think:'Let me think.',empathy:'I’m here with you.',happy:'That is lovely.',breathe:'Follow the gentle breath.',celebrate:'Wonderful work!'};
      if(lines[action]){
        const u=new SpeechSynthesisUtterance(lines[action]);u.rate=.95;u.pitch=1.1;
        const voices=speechSynthesis.getVoices();
        u.voice=voices.find(v=>/en-IN/i.test(v.lang)&&/female|heera|veena/i.test(v.name))||voices.find(v=>/female|heera|zira|samantha|veena/i.test(v.name))||voices.find(v=>/^en/i.test(v.lang))||null;
        speechSynthesis.speak(u);
      }
    }
  }
}
