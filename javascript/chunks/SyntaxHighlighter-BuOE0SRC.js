import{y as e,r as t,bK as o,aX as s,bL as r,x as n}from"./main-BYSorFb7.js";import{u as i,g as a}from"./tagColors-B3RBtdST.js";const l=e(({css:e,token:t,cx:o,stylish:s,prefixCls:r})=>{const n=`${r}-highlighter`;return{container:e`
      pointer-events: none;

      position: absolute;
      z-index: 0;

      overflow: hidden;
      box-sizing: border-box;

      padding: calc(8px + var(--input-border-width));

      pre {
        font-family: ${t.fontFamilyCode} !important;
        font-size: var(--lobe-prompt-font-size, 14px) !important;
        line-height: 1.5 !important;
        word-wrap: break-word !important;
        white-space: pre-wrap !important;
        vertical-align: bottom !important;
      }
    `,loading:o(s.blur,e`
        position: absolute;
        z-index: 10;
        top: 0;
        right: 0;

        display: flex;
        align-items: center;
        justify-content: center;

        height: 34px;
        padding: 0 8px;
        border-radius: ${t.borderRadius}px;

        font-family: ${t.fontFamilyCode};
        color: ${t.colorTextTertiary};
      `),shiki:o(`${n}-shiki`,e`
        margin: 0;

        .shiki {
          overflow-x: auto;
          padding: 0;
          background: none !important;

          code,
          code span {
            font-family: ${t.fontFamilyCode} !important;
          }
        }
      `)}}),d=[{match:"[,]",name:"comma"},{match:"AND",name:"and"},{match:"BREAK",name:"break"},{captures:{0:{name:"model-bracket"},1:{name:"model-type"},2:{name:"model-name"},3:{name:"number"}},match:"<([^:]+):([^:]+):([^>]+)>"},{match:"[<|>]",name:"model-bracket"},{match:"[(|)|\\[|\\]|{|}\\\\]",name:"bracket"},{match:":\\d*\\.?\\d+|:\\.\\d+",name:"number"},{match:"[:|]",name:"func"},{match:"__.*__",name:"wildcards"}].map(e=>({captures:e.captures?Object.fromEntries(Object.entries(e.captures).map(([e,t])=>[Number(e),t.name])):void 0,name:e.name,re:new RegExp(e.match,"dg")})),c={dark:void 0,light:void 0},m=e=>{var t;const o=e?"dark":"light",s=c[o];if(s)return s;const r=(e=>{const t=e?"dark":"light",o=e?"#e5e7eb":"#1f2937",s=e?"#c4b5fd":"#6d28d9";return{colors:{"editor.foreground":o},name:t,tokenColors:[{scope:"comma",settings:{foreground:o}},{scope:["and","break"],settings:{foreground:e?"#93c5fd":"#1d4ed8"}},{scope:"bracket",settings:{foreground:s}},{scope:"model-type",settings:{fontStyle:"italic",foreground:e?"#fdba74":"#9a3412"}},{scope:"model-name",settings:{foreground:e?"#fcd34d":"#92400e"}},{scope:"model-bracket",settings:{foreground:s}},{scope:"number",settings:{foreground:s}},{scope:"func",settings:{foreground:s}},{scope:"wildcards",settings:{foreground:e?"#fde68a":"#854d0e"}}],type:t}})(e),n={};for(const a of r.tokenColors||[])for(const e of[a.scope||[]].flat())n[e]=a.settings;const i={foreground:null==(t=r.colors)?void 0:t["editor.foreground"],lines:new Map,scopes:n};return c[o]=i,i},g=e=>m(e).foreground,p=(e,t)=>{const o=m(t),s=o.lines.get(e);if(void 0!==s)return s;const r=[];for(const[n,i]of(e=>{const t=[],o=new Map;let s=0;for(;s<e.length;){let r;for(const t of d){let n=o.get(t);(void 0===n||n&&n.index<s)&&(t.re.lastIndex=s,n=t.re.exec(e),o.set(t,n)),n&&n[0].length>0&&(!r||n.index<r.match.index)&&(r={match:n,rule:t})}if(!r){t.push([e.slice(s),void 0]);break}const{match:n,rule:i}=r;n.index>s&&t.push([e.slice(s,n.index),void 0]);const a=n.index,l=a+n[0].length;if(i.captures){const o=n.indices;let s=a;for(const[r,n]of Object.entries(i.captures)){const a=o[Number(r)];"0"!==r&&a&&(s<a[0]&&t.push([e.slice(s,a[0]),i.captures[0]]),t.push([e.slice(...a),n]),s=a[1])}s<l&&t.push([e.slice(s,l),i.captures[0]])}else t.push([n[0],i.name]);s=l}return t})(e)){const e=i?o.scopes[i]:void 0,t=`color:${(null==e?void 0:e.foreground)||o.foreground}`+("italic"===(null==e?void 0:e.fontStyle)?";font-style:italic":""),s=r.at(-1);s&&s.style===t&&s.scope===i?s.text+=n:r.push({scope:i,style:t,text:n})}return o.lines.size>=4096&&o.lines.delete(o.lines.keys().next().value),o.lines.set(e,r),r},h=t.memo(({categoryColor:e,dark:t,flags:o,text:s})=>{const r=g(t);return p(s,t).map(({scope:t,style:s,text:i},a)=>{const[l,d]=s.split(";"),c=((e,t)=>!e||("model-type"===e||"model-name"===e||"model-bracket"===e?t.models:"bracket"===e||"number"===e||"func"===e?t.weights:"wildcards"===e?t.wildcards:"and"!==e&&"break"!==e||t.keywords))(t,o),m=c?l.slice(6):r,g=o.tagColors&&e&&m.toLowerCase()===r.toLowerCase()&&","!==i.trim()?e:m;return n.jsx("span",{style:{color:g,fontStyle:c&&d?"italic":void 0},children:i},a)})}),f=e=>e.split(new RegExp("(?<=,)")),u=t.memo(({dark:e,flags:t,line:o})=>n.jsx("span",{className:"line",children:f(o).map((o,s)=>n.jsx(h,{categoryColor:t.tagColors?a(o,e):void 0,dark:e,flags:t,text:o},s))})),x=t.memo(({children:e})=>{const{styles:a}=l(),{isDarkMode:d}=o(),c=s(e=>({keywords:e.setting.highlightKeywords??!0,models:e.setting.highlightModels??!0,tagColors:e.setting.highlightTagColors??!0,weights:e.setting.highlightWeights??!0,wildcards:e.setting.highlightWildcards??!0}),r),m=t.useMemo(()=>e.split(/\r\n|\r|\n/),[e]),p=t.useMemo(()=>c.tagColors?m.flatMap(f):[],[c.tagColors,m]),h=i(p,d);return n.jsx("div",{className:a.shiki,children:n.jsx("pre",{className:"shiki "+(d?"dark":"light"),style:{color:g(d)},children:n.jsx("code",{id:"lobe_highlighter",children:m.map((e,o)=>n.jsxs(t.Fragment,{children:[o>0&&"\n",n.jsx(u,{colorVersion:h,dark:d,flags:c,line:e})]},o))})})})});export{x as S,l as u};
