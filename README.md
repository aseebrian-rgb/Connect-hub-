
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="theme-color" content="#123b8b">
  <title>ConnectHub | University Learning</title>

  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: Arial, sans-serif;
      background: #f4f7fc;
      color: #17243b;
    }

    header {
      background: #123b8b;
      color: white;
      padding: 18px 6%;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .logo {
      font-size: 25px;
      font-weight: bold;
    }

    nav a {
      color: white;
      text-decoration: none;
      margin-left: 20px;
    }

    .hero {
      text-align: center;
      padding: 85px 20px;
      background: linear-gradient(135deg, #e7efff, #ffffff);
    }

    .hero h1 {
      color: #123b8b;
      font-size: 42px;
      margin-bottom: 18px;
    }

    .hero p {
      max-width: 650px;
      margin: auto;
      line-height: 1.7;
      color: #58677e;
      font-size: 17px;
    }

    .btn {
      display: inline-block;
      margin-top: 25px;
      padding: 13px 25px;
      background: #2459c5;
      color: white;
      border: none;
      border-radius: 8px;
      text-decoration: none;
      font-size: 16px;
      cursor: pointer;
    }

    .section {
      padding: 55px 6%;
      text-align: center;
    }

    .section h2 {
      color: #123b8b;
      margin-bottom: 30px;
      font-size: 28px;
    }

    .features {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 20px;
    }

    .card {
      background: white;
      padding: 28px 20px;
      border-radius: 12px;
      box-shadow: 0 3px 15px rgba(0,0,0,0.06);
    }

    .card h3 {
      color: #2459c5;
      margin-bottom: 12px;
    }

    .card p {
      color: #68768b;
      line-height: 1.6;
    }

    footer {
      background: #123b8b;
      color: white;
      text-align: center;
      padding: 25px;
      margin-top: 35px;
    }

    @media (max-width: 600px) {
      header {
        flex-direction: column;
        gap: 12px;
      }

      nav a {
        margin: 0 8px;
        font-size: 14px;
      }

      .hero h1 {
        font-size: 32px;
      }
    }
  </style>
</head>

<body>

  <header>
    <div class="logo">ConnectHub</div>

    <nav>
      <a href="#home">Home</a>
      <a href="#features">Features</a>
      <a href="#about">About</a>
    </nav>
  </header>

  <section class="hero" id="home">
    <h1>Learn Better. Grow Together.</h1>

    <p>
      Welcome to ConnectHub, a university learning platform
      connecting students, lecturers and universities in one
      academic community.
    </p>

    <a href="#features" class="btn">Explore ConnectHub</a>
  </section>

  <section class="section" id="features">
    <h2>Our Learning Platform</h2>

    <div class="features">

      <div class="card">
        <h3>📚 Learning Materials</h3>
        <p>
          Access lecture notes, documents, presentations
          and learning resources.
        </p>
      </div>

      <div class="card">
        <h3>🎥 Live Lectures</h3>
        <p>
          Connect with lecturers and attend scheduled
          online lectures.
        </p>
      </div>

      <div class="card">
        <h3>📅 Timetable</h3>
        <p>
          Organise your academic schedule and keep track
          of upcoming classes.
        </p>
      </div>

      <div class="card">
        <h3>📝 Assignments</h3>
        <p>
          Access assignments, submit coursework and
          follow academic deadlines.
        </p>
      </div>

      <div class="card">
        <h3>💬 Discussions</h3>
        <p>
          Share ideas, ask questions and interact
          with other learners.
        </p>
      </div>

      <div class="card">
        <h3>🎓 University Community</h3>
        <p>
          Bring students, lecturers and university
          administrators together.
        </p>
      </div>

    </div>
  </section>

  <section class="section" id="about">
    <h2>About ConnectHub</h2>

    <p>
      Our mission is to make university teaching and
      learning easier, more accessible and reliable.
    </p>
  </section>

  <footer>
    <p>© 2026 ConnectHub. Learn Together. Move Forward.</p>
  </footer>

</body>
</html>

