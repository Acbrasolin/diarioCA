<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Cadastrar coordenador - Diário CA</title>
    <style>
        body { font-family: system-ui, sans-serif; background: #f4f5f7; margin: 0; }
        .card { max-width: 420px; margin: 40px auto; background: #fff; padding: 24px; border-radius: 8px; box-shadow: 0 1px 4px rgba(0,0,0,.1); }
        label { display: block; margin-top: 16px; font-weight: 600; font-size: 14px; }
        input, select { width: 100%; padding: 8px; margin-top: 4px; border: 1px solid #ccc; border-radius: 4px; box-sizing: border-box; }
        button { margin-top: 24px; width: 100%; padding: 10px; background: #1f6feb; color: #fff; border: 0; border-radius: 4px; cursor: pointer; font-size: 15px; }
        .erro { color: #c0392b; font-size: 13px; margin-top: 4px; }
        .sucesso { background: #e6f4ea; color: #1e7b34; padding: 10px; border-radius: 4px; margin-bottom: 8px; }
    </style>
</head>
<body>
    <div class="card">
        <h1 style="margin-top:0">Cadastrar coordenador</h1>

        @if (session('status'))
            <div class="sucesso">{{ session('status') }}</div>
        @endif

        <form method="POST" action="{{ route('coordenadores.store') }}">
            @csrf

            <label for="email">E-mail</label>
            <input type="email" id="email" name="email" value="{{ old('email') }}" required>
            @error('email') <div class="erro">{{ $message }}</div> @enderror

            <label for="senha">Senha</label>
            <input type="password" id="senha" name="senha" required>
            @error('senha') <div class="erro">{{ $message }}</div> @enderror

            <label for="senha_confirmation">Confirmar senha</label>
            <input type="password" id="senha_confirmation" name="senha_confirmation" required>

            <label for="id_etec">ETEC</label>
            <select id="id_etec" name="id_etec" required>
                <option value="">Selecione...</option>
                @foreach ($etecs as $etec)
                    <option value="{{ $etec->id_etec }}" @selected(old('id_etec') == $etec->id_etec)>
                        {{ $etec->descritivo }}
                    </option>
                @endforeach
            </select>
            @error('id_etec') <div class="erro">{{ $message }}</div> @enderror

            <label for="id_curso">Curso</label>
            <select id="id_curso" name="id_curso">
                <option value="">Coordenador geral (sem curso)</option>
                @foreach ($cursos as $curso)
                    <option value="{{ $curso->id_curso }}" @selected(old('id_curso') == $curso->id_curso)>
                        {{ $curso->descritivo }}
                    </option>
                @endforeach
            </select>
            @error('id_curso') <div class="erro">{{ $message }}</div> @enderror

            <button type="submit">Cadastrar</button>
        </form>
    </div>
</body>
</html>