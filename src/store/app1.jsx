
import React, { useState, useEffect } from 'react';

const App = () => {

    const [users, setUsers] = useState([]);
    const[skip,setSkip]=useState(0);

    useEffect(() => {
        if(name){
        fetch('https://dummyjson.com/users?limit=5&skip=0')
            .then(res => res.json())
            .then((data) => {
                console.log(data);
                setUsers(data.users);
            });
    }, [skip]);
    function handlenext(){
        setSkip(skip+5);

    }
    function handleprev(){
        setSkip(skip-5);
    }
    useEffect

    return (
        <>
            <h1>All Users</h1>
    <ol></ol>
            {users.map((user) => (
                <div key={user.id}>
                    <h3><li key={user.id}></li>{user.firstName} {user.lastName}</h3>
                    <p>{user.email}</p>
                </div>
            ))}
            </ol>
        </>
    );
};

export default App;
