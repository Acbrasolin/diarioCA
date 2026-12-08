<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Entrar - Diário CA</title>
    <style>
        body { font-family: system-ui, sans-serif; background: #f4f5f7; margin: 0; }
        .card { max-width: 380px; margin: 80px auto; background: #fff; padding: 24px; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.1); }
        label { display: block; margin-top: 16px; font-weight: 600; font-size: 14px; }
        input { width: 100%; padding: 8px; margin-top: 4px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
        button { margin-top: 24px; width: 100%; padding: 10px; background: #1f6feb; color: #fff; border: 0; border-radius: 4px; cursor: pointer; font-size: 15px; }
        .erro { color: #c0392b; font-size: 13px; margin-top: 4px; }
    </style>
</head>
<body>
    <div class="card">
        <h1 style="margin-top:0">Diário CA</h1>

        <form method="POST" action="{{ route('login.attempt') }}">
            @csrf

            <p style="text-align:center;font-size:14px">Aluno? <a href="{{ route('alunos.create') }}">Cadastre-se</a></p>

            <label for="email">E-mail</label>
            <input type="email" id="email" name="email" value="{{ old('email') }}" required autofocus>
            @error('email') <div class="erro">{{ $message }}</div> @enderror

            <label for="senha">Senha</label>
            <input type="password" id="senha" name="senha" required>
            @error('senha') <div class="erro">{{ $message }}</div> @enderror

            @if (session('status'))
                <div style="background:#e6f4ea;color:#1e7b34;padding:10px;border-radius:4px;margin-bottom:8px">{{ session('status') }}</div>
            @endif

            <button type="submit">Entrar</button>
        </form>
    </div>
</body>
</html>