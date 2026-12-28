import { useEffect, useState } from "react";

const sessionKey = "blog-demo-session";
function apiFetch(path, options = {}) {
  let session = localStorage.getItem(sessionKey);
  if (!session || !/^[0-9a-f-]{36}$/i.test(session)) {
    session = crypto.randomUUID();
    localStorage.setItem(sessionKey, session);
  }
  return fetch(path, {
    ...options,
    headers: { ...options.headers, "X-Demo-Session": session },
  });
}

function App() {
  // =========================
  // STATE
  // =========================

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  // Create post
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [error, setError] = useState("");

  // Detail view
  const [selectedPost, setSelectedPost] = useState(null);

  // Edit post
  const [editingPost, setEditingPost] = useState(null);
  const [editError, setEditError] = useState("");


  // =========================
  // GET ALL POSTS
  // =========================

  const fetchPosts = () => {
    setLoading(true);
    setLoadError("");

    apiFetch("/api/posts")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to fetch posts");
        }

        return response.json();
      })
      .then((data) => {
        setPosts(data);
        setLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching posts:", error);
        setLoadError("Could not load posts. Please try again.");
        setLoading(false);
      });
  };


  // Load posts when application starts
  useEffect(() => {
    fetchPosts();
  }, []);


  // =========================
  // CREATE POST
  // =========================

  const handleSubmit = (event) => {
    event.preventDefault();

    // Check required fields
    if (!title.trim() || !content.trim()) {
      setError("Title and content are required.");
      return;
    }

    setError("");

    apiFetch("/api/posts", {
      method: "POST",

      headers: {
        "Content-Type": "application/json",
      },

      body: JSON.stringify({
        title: title.trim(),
        content: content.trim(),
      }),
    })
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to create post");
        }

        return response.json();
      })
      .then((newPost) => {
        // Add the new post to the list
        setPosts((currentPosts) => [
          ...currentPosts,
          newPost,
        ]);

        // Clear form
        setTitle("");
        setContent("");
        setError("");

        // Close form
        setShowForm(false);
      })
      .catch((error) => {
        console.error("Error creating post:", error);
        setError("Could not create the post.");
      });
  };


  // =========================
  // UPDATE POST
  // =========================

  const handleEditSubmit = (event) => {
    event.preventDefault();

    if (!editingPost) {
      return;
    }

    // Validation
    if (
      !editingPost.title.trim() ||
      !editingPost.content.trim()
    ) {
      setEditError("Title and content are required.");
      return;
    }

    setEditError("");

    apiFetch(
      `/api/posts/${editingPost.id}`,
      {
        method: "PUT",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          title: editingPost.title.trim(),
          content: editingPost.content.trim(),
        }),
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to update post");
        }

        return response.json();
      })
      .then((updatedPost) => {
        // Update post in the list
        setPosts((currentPosts) =>
          currentPosts.map((post) =>
            post.id === updatedPost.id
              ? updatedPost
              : post
          )
        );

        // If the detail page is showing this post,
        // update that too
        if (
          selectedPost &&
          selectedPost.id === updatedPost.id
        ) {
          setSelectedPost(updatedPost);
        }

        // Close edit form
        setEditingPost(null);
        setEditError("");
      })
      .catch((error) => {
        console.error("Error updating post:", error);
        setEditError("Could not update the post.");
      });
  };


  // =========================
  // DELETE POST
  // =========================

  const handleDelete = (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this post?"
    );

    if (!confirmed) {
      return;
    }

    apiFetch(
      `/api/posts/${id}`,
      {
        method: "DELETE",
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to delete post");
        }

        return response.json();
      })
      .then(() => {
        // Remove post from the list
        setPosts((currentPosts) =>
          currentPosts.filter(
            (post) => post.id !== id
          )
        );

        // Close edit form if open
        if (
          editingPost &&
          editingPost.id === id
        ) {
          setEditingPost(null);
          setEditError("");
        }

        // Close detail page if showing deleted post
        if (
          selectedPost &&
          selectedPost.id === id
        ) {
          setSelectedPost(null);
        }
      })
      .catch((error) => {
        console.error("Error deleting post:", error);
        window.alert("Could not delete the post. Please try again.");
      });
  };


  // =========================
  // OPEN EDIT FORM
  // =========================

  const startEditing = (post) => {
    setEditingPost({
      ...post,
    });

    setEditError("");

    // Close create form
    setShowForm(false);

    // Close detail view
    setSelectedPost(null);
  };


  // =========================
  // PAGE
  // =========================

  return (
    <div className="container">

      {/* =========================
          DETAIL VIEW
      ========================= */}

      {selectedPost ? (

        <div className="detail-container">

          <button
            className="back-btn"
            onClick={() => setSelectedPost(null)}
          >
            ← Back to Posts
          </button>

          <h1>{selectedPost.title}</h1>

          <div className="detail-content">
            <p>{selectedPost.content}</p>
          </div>

          <br />

          <button
            className="edit-btn"
            onClick={() =>
              startEditing(selectedPost)
            }
          >
            Edit Post
          </button>

          <button
            className="delete-btn"
            onClick={() =>
              handleDelete(selectedPost.id)
            }
          >
            Delete Post
          </button>

        </div>

      ) : (

        <>
          {/* =========================
              HEADER
          ========================= */}

          <header className="header">

            <h1>My Blog</h1>

            <button
              className="create-btn"
              onClick={() => {
                setShowForm(true);
                setEditingPost(null);
                setError("");
              }}
            >
              + Create Post
            </button>

          </header>
          <p>Portfolio demo — posts are saved in your own browser-linked workspace. Please use sample content only.</p>


          {/* =========================
              EDIT POST FORM
          ========================= */}

          {editingPost && (

            <div className="form-container">

              <h2>Edit Post</h2>

              <form onSubmit={handleEditSubmit}>

                <label>Title</label>

                <input
                  type="text"
                  value={editingPost.title}
                  onChange={(event) =>
                    setEditingPost({
                      ...editingPost,
                      title: event.target.value,
                    })
                  }
                  placeholder="Enter post title"
                />

                <label>Content</label>

                <textarea
                  value={editingPost.content}
                  onChange={(event) =>
                    setEditingPost({
                      ...editingPost,
                      content: event.target.value,
                    })
                  }
                  placeholder="Write your post..."
                  rows="8"
                />

                {editError && (
                  <p className="error">
                    {editError}
                  </p>
                )}

                <div className="form-buttons">

                  <button
                    type="submit"
                    className="submit-btn"
                  >
                    Save Changes
                  </button>

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setEditingPost(null);
                      setEditError("");
                    }}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>

          )}


          {/* =========================
              CREATE POST FORM
          ========================= */}

          {showForm && (

            <div className="form-container">

              <h2>Create New Post</h2>

              <form onSubmit={handleSubmit}>

                <label>Title</label>

                <input
                  type="text"
                  value={title}
                  onChange={(event) =>
                    setTitle(event.target.value)
                  }
                  placeholder="Enter post title"
                />

                <label>Content</label>

                <textarea
                  value={content}
                  onChange={(event) =>
                    setContent(event.target.value)
                  }
                  placeholder="Write your post..."
                  rows="8"
                />

                {error && (
                  <p className="error">
                    {error}
                  </p>
                )}

                <div className="form-buttons">

                  <button
                    type="submit"
                    className="submit-btn"
                  >
                    Create Post
                  </button>

                  <button
                    type="button"
                    className="cancel-btn"
                    onClick={() => {
                      setShowForm(false);
                      setTitle("");
                      setContent("");
                      setError("");
                    }}
                  >
                    Cancel
                  </button>

                </div>

              </form>

            </div>

          )}


          {/* =========================
              POSTS SECTION
          ========================= */}

          <main>

            <h2>Blog Posts</h2>

            {loadError ? (
              <div className="empty-message"><p role="alert">{loadError}</p><button onClick={fetchPosts}>Retry</button></div>
            ) : loading ? (

              <p>Loading posts...</p>

            ) : posts.length === 0 ? (

              <div className="empty-message">

                <h3>No posts yet</h3>

                <br />

                <p>
                  Create your first blog post
                  to get started!
                </p>

              </div>

            ) : (

              <div className="posts-grid">

                {posts.map((post) => (

                  <div
                    className="post-card"
                    key={post.id}
                  >

                    <h2>{post.title}</h2>

                    <p>{post.content}</p>

                    <div>

                      {/* READ */}

                      <button
                        className="read-btn"
                        onClick={() =>
                          setSelectedPost(post)
                        }
                      >
                        Read More
                      </button>


                      {/* EDIT */}

                      <button
                        className="edit-btn"
                        onClick={() =>
                          startEditing(post)
                        }
                      >
                        Edit
                      </button>


                      {/* DELETE */}

                      <button
                        className="delete-btn"
                        onClick={() =>
                          handleDelete(post.id)
                        }
                      >
                        Delete
                      </button>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </main>

        </>

      )}

    </div>
  );
}

export default App;