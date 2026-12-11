function Countdisplay({ count, dispatch }) {

    function handeldouble() {
        dispatch({ type: 'double' });
    }
    function handelhalf(){
        dispatch({ type: 'half' });
    }

    return (
        <>
            <h1>Count Display</h1>
            <h2>{count}</h2>
            <button onClick={handeldouble}>Double Increment</button>
            <button onClick={handelhalf}>Half Decrement</button>
        </>
    );
}

export default Countdisplay;