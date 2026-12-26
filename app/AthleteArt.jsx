'use client'
import React,{useState} from 'react'
import {coverSource} from './athlete-visuals.mjs'
// Original vector silhouettes: decorative, not exercise instructions or personal likeness.
const poses={
 strength:{head:[220,55],torso:'M210 78 Q237 75 250 111 L245 162 188 162 191 110Z',arms:'M201 91L157 103 141 63 M243 91L286 104 302 64',legs:'M202 158L171 207 149 250 M234 158L264 207 288 250',props:<><path d="M123 51l35-10m-29 25l35-10M283 41l36 10m-40 5l36 10" stroke="#dbe7ff" strokeWidth="11" strokeLinecap="round"/></>},
 control:{head:[247,60],torso:'M237 79 Q259 81 265 111 L237 150 184 142 201 104Z',arms:'M235 89L272 135 263 179 M207 103L188 144 177 180',legs:'M207 145L153 148 105 137 M226 146L159 166 109 160',props:<path d="M148 192H291m-130 1v25m117-25v25" stroke="#dbe7ff" strokeWidth="8" strokeLinecap="round"/>},
 endurance:{head:[251,47],torso:'M231 67 Q257 61 268 88 L242 139 190 130 210 89Z',arms:'M226 81L193 106 155 79 M253 80L283 118 316 98',legs:'M213 134L167 176 115 207 M232 137L274 176 253 236',props:<path d="M74 127h61m-84 23h86m-48 24h39" stroke="#b7d7ff" opacity=".8" strokeWidth="5" strokeLinecap="round"/>},
 combat:{head:[239,52],torso:'M220 73 Q245 74 260 111 L248 158 194 155 192 113Z',arms:'M209 88L174 109 192 72 M250 92L282 99 316 80',legs:'M209 153L174 198 139 248 M237 153L273 189 285 245',props:<><circle cx="195" cy="69" r="18" fill="#dbe7ff"/><circle cx="316" cy="80" r="18" fill="#dbe7ff"/></>},
 recovery:{head:[231,87],torso:'M217 106 Q239 101 250 128 L246 174 200 174 201 131Z',arms:'M211 119L179 155 150 163 M242 120L274 154 304 162',legs:'M209 170L145 184 196 218 M240 170L303 184 253 218',props:<path d="M109 225H338" stroke="#ccdcff" strokeWidth="7" strokeLinecap="round"/>}
}
export function AthleteArt({category,row}){
 const source=coverSource(row),[failed,Failed]=useState(false),show=source&&!failed,pose=poses[category.id]||poses.strength
 if(show)return <div className="athlete-photo" aria-hidden="true"><img src={source} alt="" onError={()=>Failed(true)}/></div>
 if(category.id==='explosive')return <div className="athlete-flight" aria-hidden="true"/>
 return <svg className="athlete-art" viewBox="0 0 360 280" aria-hidden="true" preserveAspectRatio="xMidYMid meet"><g opacity=".16" fill="none" stroke="#dfe9ff" strokeWidth="1"><circle cx="228" cy="139" r="111"/><circle cx="228" cy="139" r="87"/><path d="M42 139H352M228 18v244"/></g><text x="338" y="78" textAnchor="end" fontSize="78" fill="#d5e0ff" opacity=".14" fontWeight="700">{category.code}</text><g opacity=".9">{pose.props}<path d={pose.legs} stroke="#bbcffb" strokeWidth="23" strokeLinecap="round" strokeLinejoin="round"/><path d={pose.arms} stroke="#d8e6ff" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round"/><path d={pose.torso} fill="#ecf3ff" stroke="#dbe7ff" strokeWidth="2"/><path d={pose.torso} fill="none" stroke="#7c9ae4" strokeWidth="1.4" opacity=".45"/><circle cx={pose.head[0]} cy={pose.head[1]} r="16" fill="#e9f1ff"/></g><text x="345" y="259" textAnchor="end" fontSize="11" letterSpacing="2" fill="#e2ebff" opacity=".85">FORM / ATHLETE</text></svg>
}
