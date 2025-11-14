/**
 * Firebase Posts Manager
 * Pure Firebase - No localStorage, No manual files
 * All data stored in Firebase Realtime Database
 */

class FirebasePostsManager {
    constructor() {
        this.dbRef = null;
        this.isReady = false;
        this.initFirebase();
    }

    // Initialize Firebase
    initFirebase() {
        // Wait for Firebase to be ready
        const checkFirebase = setInterval(() => {
            if (window.postsFirebaseReady && window.postsFirebaseDB) {
                this.dbRef = window.postsFirebaseDB.ref('posts');
                this.isReady = true;
                console.log('✅ Firebase Posts Manager ready');
                clearInterval(checkFirebase);
            }
        }, 100);

        // Timeout after 10 seconds
        setTimeout(() => {
            if (!this.isReady) {
                console.error('❌ Firebase initialization timeout');
                clearInterval(checkFirebase);
            }
        }, 10000);
    }

    // Get all posts from Firebase
    async getAllPosts() {
        if (!this.isReady) {
            console.error('❌ Firebase not ready');
            return [];
        }

        try {
            const snapshot = await this.dbRef.once('value');
            const data = snapshot.val();
            
            if (!data) {
                console.log('📭 No posts in Firebase');
                return [];
            }

            // Convert object to array
            const posts = Object.keys(data).map(key => ({
                ...data[key],
                id: parseInt(key)
            }));

            console.log(`✅ Loaded ${posts.length} posts from Firebase`);
            return posts.sort((a, b) => b.id - a.id); // Sort by ID descending
        } catch (error) {
            console.error('❌ Error loading posts:', error);
            return [];
        }
    }

    // Get single post by ID
    async getPostById(id) {
        if (!this.isReady) {
            console.error('❌ Firebase not ready');
            return null;
        }

        try {
            const snapshot = await this.dbRef.child(id.toString()).once('value');
            const post = snapshot.val();
            
            if (post) {
                post.id = parseInt(id);
                console.log(`✅ Loaded post: ${post.title}`);
                return post;
            }
            
            console.log(`⚠️ Post ID ${id} not found`);
            return null;
        } catch (error) {
            console.error('❌ Error loading post:', error);
            return null;
        }
    }

    // Save post to Firebase
    async savePost(post) {
        if (!this.isReady) {
            console.error('❌ Firebase not ready');
            throw new Error('Firebase not initialized');
        }

        try {
            // If no ID, generate new one
            if (!post.id) {
                const posts = await this.getAllPosts();
                post.id = this.generateId(posts);
                console.log(`➕ Adding new post ID ${post.id}: ${post.title}`);
            } else {
                console.log(`✏️ Updating post ID ${post.id}: ${post.title}`);
            }

            // Save to Firebase
            await this.dbRef.child(post.id.toString()).set(post);
            console.log(`✅ Saved to Firebase: ${post.title}`);
            
            return post;
        } catch (error) {
            console.error('❌ Error saving post:', error);
            throw error;
        }
    }

    // Delete post from Firebase
    async deletePost(id) {
        if (!this.isReady) {
            console.error('❌ Firebase not ready');
            throw new Error('Firebase not initialized');
        }

        try {
            await this.dbRef.child(id.toString()).remove();
            console.log(`✅ Deleted post ID ${id} from Firebase`);
            return true;
        } catch (error) {
            console.error('❌ Error deleting post:', error);
            throw error;
        }
    }

    // Generate new ID
    generateId(posts) {
        if (posts.length === 0) return 1;
        return Math.max(...posts.map(p => p.id || 0)) + 1;
    }

    // Export posts-data.js from Firebase
    async generatePostsDataFile() {
        const posts = await this.getAllPosts();
        
        const jsContent = `// Posts Data - Exported from Firebase
// Last updated: ${new Date().toLocaleString()}
// Total posts: ${posts.length}

window.POSTS_DATA = ${JSON.stringify(posts, null, 2)};
`;
        
        const blob = new Blob([jsContent], { type: 'text/javascript' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'posts-data.js';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        console.log(`✅ Exported ${posts.length} posts to posts-data.js`);
        return posts.length;
    }

    // Sync Firebase to posts-data.js (for homepage)
    async syncToPostsData() {
        const posts = await this.getAllPosts();
        
        // Update window.POSTS_DATA for immediate use
        window.POSTS_DATA = posts;
        
        console.log(`✅ Synced ${posts.length} posts to window.POSTS_DATA`);
        return posts;
    }
}

// Initialize Firebase Posts Manager
window.postsManager = new FirebasePostsManager();
console.log('🔥 Firebase Posts Manager loaded');
