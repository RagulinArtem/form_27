'use client'
import React,{useState} from 'react'
import {artwork,coverSource} from './athlete-visuals.mjs'
export function AthleteArt({category,row,day,focus}){
 const source=coverSource(row),[failed,Failed]=useState(false)
 if(source&&!failed)return <div className="athlete-photo" aria-hidden="true"><img src={source} alt="" onError={()=>Failed(true)}/></div>
 const style=artwork(category.id,day,focus)
 if(!style)return <div className="athlete-flight" aria-hidden="true"/>
 return <span aria-hidden="true" className="sportTile" style={style}/>
}
