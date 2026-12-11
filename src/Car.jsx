function Car() {
  return <h1>I am a car</h1>;
}

function Garage() {
  return (
    <>
      <h1>Who lives in my Garage?</h1>
      <Car />
    </>
  );
}

export {Car,Garage};