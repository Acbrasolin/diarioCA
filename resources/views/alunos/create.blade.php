<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Cadastrar - Diário CA</title>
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

        <form method="POST" action="{{ route('alunos.store') }}">
            @csrf

            <label for="email">E-mail</label>
            <input type="email" id="email" name="email" value="{{ old('email') }}" required>
            @error('email') <div class="erro">{{ $message }}</div> @enderror

            <label for="rm">RM</label>
            <input type="text" id="rm" name="rm" value="{{ old('rm') }}" required>
            @error('rm') <div class="erro">{{ $message }}</div> @enderror

            <label for="id_classe">Turma</label>
            <select id="id_classe" name="id_classe" required>
                <option value="">Selecione...</option>
                @foreach ($classes as $classe)
                    <option value="{{ $classe->id_classe }}" @selected(old('id_classe') == $classe->id_classe)>
                        {{ $classe->rotulo }}
                    </option>
                @endforeach
            </select>
            @error('id_classe') <div class="erro">{{ $message }}</div> @enderror

            <label for="senha">Senha</label>
            <input type="password" id="senha" name="senha" required>
            @error('senha') <div class="erro">{{ $message }}</div> @enderror

            <label for="senha_confirmation">Confirmar senha</label>
            <input type="password" id="senha_confirmation" name="senha_confirmation" required>

            <button type="submit">Cadastrar</button>
        </form>
    </div>
</body>
</html>