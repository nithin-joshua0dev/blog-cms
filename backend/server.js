const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = 5000;
const DATA_FILE = "./posts.json";

// Get all posts
app.get("/api/posts", (req, res) => {
    const posts = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    res.json(posts);
});

// Get one post
app.get("/api/posts/:id", (req, res) => {
    const posts = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));

    const post = posts.find(
        (post) => post.id === Number(req.params.id)
    );

    if (!post) {
        return res.status(404).json({
            message: "Post not found"
        });
    }

    res.json(post);
});

// Create a post
app.post("/api/posts", (req, res) => {
    const posts = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));

    const newPost = {
        id: Date.now(),
        title: req.body.title,
        content: req.body.content
    };

    posts.push(newPost);

    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(posts, null, 2)
    );

    res.status(201).json(newPost);
});

// Update a post
app.put("/api/posts/:id", (req, res) => {
    const posts = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));

    const index = posts.findIndex(
        (post) => post.id === Number(req.params.id)
    );

    if (index === -1) {
        return res.status(404).json({
            message: "Post not found"
        });
    }

    posts[index].title = req.body.title;
    posts[index].content = req.body.content;

    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(posts, null, 2)
    );

    res.json(posts[index]);
});

// Delete a post
app.delete("/api/posts/:id", (req, res) => {
    const posts = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));

    const newPosts = posts.filter(
        (post) => post.id !== Number(req.params.id)
    );

    if (newPosts.length === posts.length) {
        return res.status(404).json({
            message: "Post not found"
        });
    }

    fs.writeFileSync(
        DATA_FILE,
        JSON.stringify(newPosts, null, 2)
    );

    res.json({
        message: "Post deleted successfully"
    });
});

app.get("/", (req, res) => {
    res.send("Blog CMS Backend is running!");
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});