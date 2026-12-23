cd ./car; export LD_LIBRARY_PATH=$(ls -d $PWD/venv/lib/python*/site-packages/oidn/lib.linux.x64) OMP_NUM_THREADS=${T:-1}; exec venv/bin/python film/comp.py "$@"
