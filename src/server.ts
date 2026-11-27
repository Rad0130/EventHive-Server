import app from "./app";

const port=3000;
const main=async()=>{
    app.listen(port,()=>{
        console.log(`Server is running on port ${port}`);
    });
};

main();