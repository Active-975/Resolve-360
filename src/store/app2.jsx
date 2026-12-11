import React,{useState} from'react'
const [users,setusers]=useState([]);
const fetchusers=()=>{
    fetch('https://dummyjson.com/users?limit=5&skip=0')
    .then(res=>res.json())
    
}