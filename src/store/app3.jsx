const App=()=>{
    const[name,setName]=useState("");
    useEffect(()=>{
        fetch('https://dummyjson.com/users?limit=5&skip=0')
    .then(res=>res.json())
    .then((data)=>
    {
        console.log(data);
        setgetbyname(data.users);
    });
    },[name])
useEffect(()=>{
    if(debouncename){
        fetch('https://dummyjson.com/users?limit=5&skip=0')
        .then(res=>res.json())
        .then((data)=>){
            
        }
    }
})}