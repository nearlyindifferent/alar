                }} />
              <OutfitScroll direction={-1} />
              <OutfitScroll direction={1} />
            </div>
          </>}

          {step === 'subjects' && <>
            <h1 tabIndex={-1}>Which subjects do you study?</h1>
            <p className="onb-ask">Pick as many as you like. Each one becomes a folder.</p>
            <div className="onb-levels onb-subjects" role="group" aria-label="Your subjects">
              {[...COMMON_SUBJECTS, ...picks.filter((p) => !COMMON_SUBJECTS.includes(p))].map((name) => (
                <button key={name} type="button" aria-pressed={picks.includes(name)} className={picks.includes(name) ? 'on' : ''} onClick={() => togglePick(name)}>{name}</button>
              ))}
            </div>
            <div className="onb-extra">
              <input value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExtra() } }}
                maxLength={30} placeholder="Another subject" aria-label="Another subject" />
              <button type="button" onClick={addExtra} disabled={!extra.trim()}>Add</button>
            </div>
          </>}

          {step === 'notes' && <>
            <h1 tabIndex={-1}>Now give me something to study in {mine.name}.</h1>
            <label className="onb-drop" onDragOver={e => e.preventDefault()}
              onDrop={e => { e.preventDefault(); void take(e.dataTransfer.files[0]) }}>
              <input type="file" accept=".pdf,.txt,.md" disabled={disabled} aria-label="Choose notes file"
